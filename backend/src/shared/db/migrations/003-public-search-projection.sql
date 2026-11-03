-- RLS remains enabled/forced on all tables. Only this read-only public projection
-- executes as the migration owner, allowing non-leakproof FTS/trigram predicates
-- to use GIN indexes without exposing a general RLS bypass to the application.
DO $$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname=current_user AND (rolsuper OR rolbypassrls)) THEN
    RAISE EXCEPTION 'Search projection must be installed by the database migration administrator with BYPASSRLS';
  END IF;
END $$;
CREATE SCHEMA troki_search;
REVOKE ALL ON SCHEMA troki_search FROM PUBLIC;
GRANT USAGE ON SCHEMA troki_search TO troki_app;
-- Qualify extension calls so a writable schema cannot shadow a helper while
-- the public projection executes with its owner's privileges.
DO $$ DECLARE extension_schema text; BEGIN
  SELECT n.nspname INTO extension_schema FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='unaccent';
  EXECUTE format('CREATE OR REPLACE FUNCTION public.troki_normalize(text) RETURNS text LANGUAGE sql STABLE STRICT SET search_path=pg_catalog AS $body$ SELECT pg_catalog.lower(%I.unaccent(%L::regdictionary,$1)) $body$',extension_schema,format('%I.unaccent',extension_schema));
END $$;
SELECT set_config('search_path','pg_catalog,' || (
  SELECT quote_ident(n.nspname) FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pg_trgm'
) || ',pg_temp',true);

CREATE FUNCTION troki_search.catalog_page(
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
  IF p_kind='items' THEN
    source_sql := 'public.items i';
    predicate_sql := 'i.status=''ACTIVE'' AND i.expires_at>pg_catalog.now() AND i.expires_at>$1 AND i.quantity_available>0';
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

  -- The SQL fragments above are constants. All caller values remain parameters.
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
