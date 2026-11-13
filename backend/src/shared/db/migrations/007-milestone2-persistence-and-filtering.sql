-- ============================================================================
-- Migration 007: Milestone 2 Real Persistence, User Identity & Catalog Filtering
-- Idempotent, robust DDL for PostgreSQL 16
-- ============================================================================

-- 1. Claims Book Real Persistence (P2-03 / F-29)
CREATE SEQUENCE IF NOT EXISTS public.claims_code_seq START 1;

CREATE TABLE IF NOT EXISTS public.claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_code text NOT NULL UNIQUE DEFAULT ('REC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.claims_code_seq')::text, 4, '0')),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  claimant_name text NOT NULL,
  student_code text NOT NULL,
  email text NOT NULL,
  claim_type text NOT NULL CHECK (claim_type IN ('RECLAMO', 'QUEJA')),
  details text NOT NULL,
  request text,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_REVIEW', 'RESOLVED', 'CLOSED')),
  resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_claims_code ON public.claims(claim_code);
CREATE INDEX IF NOT EXISTS idx_claims_user_id ON public.claims(user_id);
CREATE INDEX IF NOT EXISTS idx_claims_email ON public.claims(email);

DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'troki_app') THEN
    GRANT USAGE, SELECT ON SEQUENCE public.claims_code_seq TO troki_app;
    GRANT SELECT, INSERT, UPDATE ON public.claims TO troki_app;
  END IF;
END $$;

ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS claims_access ON public.claims;
CREATE POLICY claims_access ON public.claims
  FOR ALL TO troki_app
  USING (
    troki_system()
    OR user_id = troki_uid()
    OR EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = troki_uid() AND u.role IN ('ROLE_MODERATOR', 'ROLE_ADMIN')
    )
  )
  WITH CHECK (
    troki_system()
    OR user_id = troki_uid()
    OR user_id IS NULL
  );

DO $$ DECLARE web_role text; BEGIN
  FOR web_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    IF to_regclass('public.claims') IS NOT NULL THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.claims FROM %I', web_role);
    END IF;
  END LOOP;
END $$;
REVOKE ALL PRIVILEGES ON public.claims FROM PUBLIC;

-- 2. Favorites Persistence (F-14 / RF-SRCH-010)
CREATE TABLE IF NOT EXISTS public.user_favorites (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_user_favorites_user_id ON public.user_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_user_favorites_item_id ON public.user_favorites(item_id);

DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'troki_app') THEN
    GRANT SELECT, INSERT, DELETE ON public.user_favorites TO troki_app;
  END IF;
END $$;

ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_favorites FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_favorites_access ON public.user_favorites;
CREATE POLICY user_favorites_access ON public.user_favorites
  FOR ALL TO troki_app
  USING (troki_system() OR user_id = troki_uid())
  WITH CHECK (troki_system() OR user_id = troki_uid());

DO $$ DECLARE web_role text; BEGIN
  FOR web_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    IF to_regclass('public.user_favorites') IS NOT NULL THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.user_favorites FROM %I', web_role);
    END IF;
  END LOOP;
END $$;
REVOKE ALL PRIVILEGES ON public.user_favorites FROM PUBLIC;

-- 3. Catalog Projection: Own Listings Exclusion (P1-06 / F-12)
SELECT set_config('search_path','pg_catalog,' || (
  SELECT quote_ident(n.nspname) FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pg_trgm'
) || ',pg_temp',true);

CREATE OR REPLACE FUNCTION troki_search.catalog_page(
  p_kind text, p_now timestamptz, p_q text, p_category text, p_condition text,
  p_size text, p_point text, p_min integer, p_max integer, p_affordable integer,
  p_limit integer, p_offset integer
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path FROM CURRENT SET row_security = off AS $$
DECLARE
  source_sql text; predicate_sql text; columns_sql text;
  ordering_sql text := 'i.created_at DESC,i.id';
  normalized_query text; literal_pattern text;
  total integer; page_data jsonb;
  v_uid text;
BEGIN
  IF p_kind IS NULL OR p_kind NOT IN ('items','needs') OR p_now IS NULL OR p_q IS NULL OR length(p_q)>120
    OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50 OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 499950
    OR (p_category IS NOT NULL AND p_category NOT IN ('BATAS','LIBROS','CALCULADORAS','DIBUJO','MAQUETAS','ACCESORIOS'))
    OR (p_condition IS NOT NULL AND p_condition NOT IN ('EXCELENTE','BUENO','FUNCIONAL'))
    OR (p_size IS NOT NULL AND p_size NOT IN ('XS','S','M','L','XL','XXL'))
    OR (p_point IS NOT NULL AND p_point !~ '^[A-Z][A-Z0-9_]{0,63}$')
    OR (p_min IS NOT NULL AND p_min NOT BETWEEN 0 AND 150)
    OR (p_max IS NOT NULL AND p_max NOT BETWEEN 0 AND 150)
    OR (p_affordable IS NOT NULL AND p_affordable NOT BETWEEN 0 AND 150)
    OR (p_min IS NOT NULL AND p_max IS NOT NULL AND p_min>p_max)
    OR (p_kind='needs' AND (p_condition IS NOT NULL OR p_min IS NOT NULL OR p_max IS NOT NULL OR p_affordable IS NOT NULL)) THEN
    RAISE EXCEPTION 'Invalid structured search parameters' USING ERRCODE='22023';
  END IF;

  v_uid := nullif(current_setting('app.user_id', true), '');

  IF p_kind='items' THEN
    source_sql := 'public.items i';
    predicate_sql := 'i.status=''ACTIVE'' AND i.expires_at>pg_catalog.now() AND i.expires_at>$1 AND i.quantity_available>0';
    IF v_uid IS NOT NULL AND v_uid ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
      predicate_sql := predicate_sql || ' AND i.owner_id <> ' || quote_literal(v_uid) || '::uuid';
    END IF;
    columns_sql := 'i.id,i.owner_id,i.title,i.description,i.category,i.condition,i.specs,i.unit_price_tl,i.is_solidarity_donation,i.preferred_safe_point,i.quantity_available,i.expires_at,ARRAY(SELECT p.image_id FROM public.item_photo_links p JOIN public.item_images m ON m.id=p.image_id WHERE p.item_id=i.id AND m.owner_id=i.owner_id ORDER BY p.position) AS image_ids';
  ELSE
    source_sql := 'public.needs i';
    predicate_sql := 'i.status=''OPEN'' AND i.expires_at>pg_catalog.now() AND i.expires_at>$1 AND i.quantity_pending>0';
    columns_sql := 'i.id,i.owner_id,i.title,i.description,i.category,i.specs,i.preferred_safe_point,i.quantity_needed,i.quantity_pending,i.quantity_committed,i.quantity_received,i.expires_at';
  END IF;
  normalized_query := public.troki_normalize(btrim(p_q));
  literal_pattern := '%' || replace(replace(replace(normalized_query,E'\\',E'\\\\'),'%',E'\\%'),'_',E'\\_') || '%';
  IF normalized_query<>'' THEN
    predicate_sql := predicate_sql || ' AND (i.search_vector @@ websearch_to_tsquery(''pg_catalog.spanish''::regconfig,$2) OR i.search_text %> $2 OR i.search_text LIKE $3 ESCAPE E''\\'')';
    ordering_sql := 'ts_rank(i.search_vector,websearch_to_tsquery(''pg_catalog.spanish''::regconfig,$2)) DESC,word_similarity($2,i.search_text) DESC,i.created_at DESC,i.id';
  END IF;
  IF p_category IS NOT NULL THEN predicate_sql:=predicate_sql || ' AND i.category=$4'; END IF;
  IF p_condition IS NOT NULL THEN predicate_sql:=predicate_sql || ' AND i.condition=$5'; END IF;
  IF p_size IS NOT NULL THEN predicate_sql:=predicate_sql || ' AND i.specs->>''size''=$6'; END IF;
  IF p_point IS NOT NULL THEN predicate_sql:=predicate_sql || ' AND i.preferred_safe_point=$7'; END IF;
  IF p_min IS NOT NULL THEN predicate_sql:=predicate_sql || ' AND i.unit_price_tl>=$8'; END IF;
  IF p_max IS NOT NULL THEN predicate_sql:=predicate_sql || ' AND i.unit_price_tl<=$9'; END IF;
  IF p_affordable IS NOT NULL THEN predicate_sql:=predicate_sql || ' AND i.unit_price_tl<=$10'; END IF;

  EXECUTE 'SELECT count(*)::integer FROM ' || source_sql || ' WHERE ' || predicate_sql INTO total
    USING p_now,normalized_query,literal_pattern,p_category,p_condition,p_size,p_point,p_min,p_max,p_affordable,p_limit,p_offset;
  EXECUTE 'SELECT coalesce(jsonb_agg(row_to_json(page)),''[]''::jsonb) FROM (SELECT ' || columns_sql || ' FROM ' || source_sql || ' WHERE ' || predicate_sql || ' ORDER BY ' || ordering_sql || ' LIMIT $11 OFFSET $12) page' INTO page_data
    USING p_now,normalized_query,literal_pattern,p_category,p_condition,p_size,p_point,p_min,p_max,p_affordable,p_limit,p_offset;
  RETURN jsonb_build_object('data',page_data,'total',total);
END $$;

REVOKE ALL ON FUNCTION troki_search.catalog_page(text,timestamptz,text,text,text,text,text,integer,integer,integer,integer,integer) FROM PUBLIC;
DO $$ DECLARE browser_role text; BEGIN
  FOR browser_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role') LOOP
    EXECUTE format('REVOKE ALL ON SCHEMA troki_search FROM %I',browser_role);
    EXECUTE format('REVOKE ALL ON FUNCTION troki_search.catalog_page(text,timestamptz,text,text,text,text,text,integer,integer,integer,integer,integer) FROM %I',browser_role);
  END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION troki_search.catalog_page(text,timestamptz,text,text,text,text,text,integer,integer,integer,integer,integer) TO troki_app;
