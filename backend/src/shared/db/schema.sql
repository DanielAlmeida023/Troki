CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
-- Supabase may already install extensions under "extensions", not "public".
SELECT set_config('search_path', 'public,pg_catalog,' || coalesce((
  SELECT string_agg(DISTINCT quote_ident(n.nspname), ',') FROM pg_extension e
  JOIN pg_namespace n ON n.oid=e.extnamespace
  WHERE e.extname IN ('pgcrypto','pg_trgm','unaccent')
), 'public'), true);
DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'troki_app') THEN CREATE ROLE troki_app NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF; END $$;
GRANT troki_app TO CURRENT_USER;
DO $$ DECLARE extension_schema text; BEGIN
  FOR extension_schema IN SELECT DISTINCT n.nspname FROM pg_extension e
    JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname IN ('pgcrypto','pg_trgm','unaccent')
  LOOP EXECUTE format('GRANT USAGE ON SCHEMA %I TO troki_app',extension_schema); END LOOP;
END $$;
CREATE FUNCTION troki_system() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.system',true),'false') = 'true' $$;
CREATE FUNCTION troki_uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.user_id',true),'')::uuid $$;
-- Fixed dictionary/schema: search documents are recomputed by triggers, not a falsely immutable unaccent wrapper.
CREATE FUNCTION troki_normalize(text) RETURNS text LANGUAGE sql STABLE STRICT SET search_path FROM CURRENT AS $$ SELECT lower(unaccent('unaccent'::regdictionary, $1)) $$;
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), google_sub text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE CHECK (email ~ '^[^@]+@pucp[.]edu[.]pe$'),
  full_name text NOT NULL, is_freshman boolean NOT NULL,
  role text NOT NULL DEFAULT 'ROLE_STUDENT' CHECK (role IN ('ROLE_STUDENT','ROLE_MODERATOR','ROLE_ADMIN')),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE auth_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), secret_hash text NOT NULL UNIQUE, nonce text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE sessions (
  token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id), expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE TABLE categories (
  code text PRIMARY KEY, label text NOT NULL, base_price_tl integer NOT NULL CHECK(base_price_tl BETWEEN 10 AND 150)
);
INSERT INTO categories VALUES ('BATAS','Batas',45),('CALCULADORAS','Calculadoras',125),('LIBROS','Libros',45),('DIBUJO','Instrumentos de dibujo',40),('MAQUETAS','Materiales de maquetas',25),('ACCESORIOS','Accesorios académicos',20);
-- Only identifiers and names: official coordinates are owned by Dev 2, never fabricated.
CREATE TABLE safe_points (code text PRIMARY KEY, label text NOT NULL);
INSERT INTO safe_points VALUES ('TINKUY','Tinkuy'),('CIA','Complejo de Innovación Académica'),('COMEDOR_CENTRAL','Comedor Central');
CREATE TABLE item_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES users(id), storage_key text NOT NULL UNIQUE,
  size_bytes integer NOT NULL CHECK(size_bytes > 0 AND size_bytes < 300000), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES users(id), title text NOT NULL CHECK(length(title) BETWEEN 3 AND 120),
  description text NOT NULL CHECK(length(description) <= 2000), category text NOT NULL REFERENCES categories(code),
  condition text NOT NULL CHECK(condition IN ('EXCELENTE','BUENO','FUNCIONAL')), specs jsonb NOT NULL,
  operational_checklist jsonb NOT NULL CHECK(operational_checklist @> '{"functional":true,"safe":true,"clean":true}'::jsonb),
  unit_price_tl integer NOT NULL CHECK(unit_price_tl BETWEEN 0 AND 150), is_solidarity_donation boolean NOT NULL,
  preferred_safe_point text NOT NULL REFERENCES safe_points(code),
  quantity_total integer NOT NULL CHECK(quantity_total > 0), quantity_available integer NOT NULL CHECK(quantity_available >= 0),
  quantity_reserved integer NOT NULL DEFAULT 0 CHECK(quantity_reserved >= 0), quantity_delivered integer NOT NULL DEFAULT 0 CHECK(quantity_delivered >= 0),
  status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','PAUSED','EXPIRED')),
  created_at timestamptz NOT NULL, last_activity_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
  search_text text NOT NULL DEFAULT '', search_vector tsvector NOT NULL DEFAULT ''::tsvector,
  CHECK(quantity_total = quantity_available + quantity_reserved + quantity_delivered),
  CHECK((is_solidarity_donation AND unit_price_tl=0) OR (NOT is_solidarity_donation AND unit_price_tl BETWEEN 10 AND 150))
);
CREATE TABLE item_photo_links (
  item_id uuid NOT NULL REFERENCES items(id), image_id uuid NOT NULL UNIQUE REFERENCES item_images(id), position integer NOT NULL CHECK(position BETWEEN 0 AND 4),
  PRIMARY KEY(item_id,image_id), UNIQUE(item_id,position)
);
CREATE TABLE needs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES users(id), title text NOT NULL CHECK(length(title) BETWEEN 3 AND 120),
  description text NOT NULL CHECK(length(description)<=2000), category text NOT NULL REFERENCES categories(code), specs jsonb NOT NULL,
  preferred_safe_point text NOT NULL REFERENCES safe_points(code), quantity_needed integer NOT NULL CHECK(quantity_needed > 0),
  quantity_pending integer NOT NULL CHECK(quantity_pending >= 0), quantity_committed integer NOT NULL DEFAULT 0 CHECK(quantity_committed >= 0),
  quantity_received integer NOT NULL DEFAULT 0 CHECK(quantity_received >= 0),
  status text NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','FULFILLED','EXPIRED')),
  created_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
  search_text text NOT NULL DEFAULT '', search_vector tsvector NOT NULL DEFAULT ''::tsvector,
  CHECK(quantity_needed=quantity_pending+quantity_committed+quantity_received)
);
CREATE TABLE need_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), need_id uuid NOT NULL REFERENCES needs(id), seller_id uuid NOT NULL REFERENCES users(id),
  quantity_offered integer NOT NULL CHECK(quantity_offered > 0), condition text NOT NULL CHECK(condition IN ('EXCELENTE','BUENO','FUNCIONAL')),
  specs jsonb NOT NULL, operational_checklist jsonb NOT NULL CHECK(operational_checklist @> '{"functional":true,"safe":true,"clean":true}'::jsonb),
  unit_price_tl integer NOT NULL CHECK(unit_price_tl BETWEEN 0 AND 150), is_solidarity_donation boolean NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','ACCEPTED','CANCELLED','COMPLETED')),
  created_at timestamptz NOT NULL,
  CHECK((is_solidarity_donation AND unit_price_tl=0) OR (NOT is_solidarity_donation AND unit_price_tl BETWEEN 10 AND 150))
);
CREATE TABLE need_commitments (
  escrow_id uuid PRIMARY KEY, need_id uuid NOT NULL REFERENCES needs(id), offer_id uuid NOT NULL UNIQUE REFERENCES need_offers(id),
  quantity integer NOT NULL CHECK(quantity > 0), status text NOT NULL CHECK(status IN ('COMMITTED','CANCELLED','COMPLETED')),
  created_at timestamptz NOT NULL
);
CREATE FUNCTION troki_search_document() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
  NEW.search_text := troki_normalize(NEW.title || ' ' || NEW.description);
  NEW.search_vector := to_tsvector('spanish', NEW.search_text); RETURN NEW;
END $$;
CREATE TRIGGER items_search BEFORE INSERT OR UPDATE OF title,description ON items FOR EACH ROW EXECUTE FUNCTION troki_search_document();
CREATE TRIGGER needs_search BEFORE INSERT OR UPDATE OF title,description ON needs FOR EACH ROW EXECUTE FUNCTION troki_search_document();
CREATE INDEX items_fts ON items USING gin(search_vector);
CREATE INDEX items_trgm ON items USING gin(search_text gin_trgm_ops);
CREATE INDEX needs_fts ON needs USING gin(search_vector);
CREATE INDEX needs_trgm ON needs USING gin(search_text gin_trgm_ops);
CREATE INDEX items_filters ON items(category,condition,unit_price_tl) WHERE status='ACTIVE';
CREATE INDEX items_expiry ON items(expires_at) WHERE status='ACTIVE';
CREATE INDEX needs_expiry ON needs(expires_at) WHERE status='OPEN';
CREATE INDEX items_owner ON items(owner_id);
CREATE INDEX needs_owner ON needs(owner_id);
CREATE INDEX offers_need ON need_offers(need_id);
CREATE INDEX commitments_need ON need_commitments(need_id);
CREATE INDEX photos_item ON item_photo_links(item_id);

-- Browser roles receive no table grants. Only the trusted backend can SET ROLE troki_app.
GRANT USAGE ON SCHEMA public TO troki_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON users,auth_challenges,sessions,item_images,items,item_photo_links,needs,need_offers,need_commitments TO troki_app;
GRANT SELECT ON categories,safe_points TO troki_app;
ALTER TABLE users ENABLE ROW LEVEL SECURITY; ALTER TABLE users FORCE ROW LEVEL SECURITY;
CREATE POLICY users_access ON users FOR ALL TO troki_app USING(troki_system() OR id=troki_uid()) WITH CHECK(troki_system());
ALTER TABLE auth_challenges ENABLE ROW LEVEL SECURITY; ALTER TABLE auth_challenges FORCE ROW LEVEL SECURITY;
CREATE POLICY challenges_system ON auth_challenges FOR ALL TO troki_app USING(troki_system()) WITH CHECK(troki_system());
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY; ALTER TABLE sessions FORCE ROW LEVEL SECURITY;
CREATE POLICY sessions_system ON sessions FOR ALL TO troki_app USING(troki_system()) WITH CHECK(troki_system());
ALTER TABLE categories ENABLE ROW LEVEL SECURITY; ALTER TABLE categories FORCE ROW LEVEL SECURITY;
CREATE POLICY categories_read ON categories FOR SELECT TO troki_app USING(true);
ALTER TABLE safe_points ENABLE ROW LEVEL SECURITY; ALTER TABLE safe_points FORCE ROW LEVEL SECURITY;
CREATE POLICY safe_points_read ON safe_points FOR SELECT TO troki_app USING(true);
ALTER TABLE item_images ENABLE ROW LEVEL SECURITY; ALTER TABLE item_images FORCE ROW LEVEL SECURITY;
CREATE POLICY images_access ON item_images FOR ALL TO troki_app USING(troki_system() OR owner_id=troki_uid()) WITH CHECK(troki_system() OR owner_id=troki_uid());
ALTER TABLE items ENABLE ROW LEVEL SECURITY; ALTER TABLE items FORCE ROW LEVEL SECURITY;
CREATE POLICY items_read ON items FOR SELECT TO troki_app USING(troki_system() OR owner_id=troki_uid() OR (status='ACTIVE' AND expires_at>now()));
CREATE POLICY items_insert ON items FOR INSERT TO troki_app WITH CHECK(owner_id=troki_uid());
CREATE POLICY items_write ON items FOR UPDATE TO troki_app USING(troki_system() OR owner_id=troki_uid()) WITH CHECK(troki_system() OR owner_id=troki_uid());
ALTER TABLE item_photo_links ENABLE ROW LEVEL SECURITY; ALTER TABLE item_photo_links FORCE ROW LEVEL SECURITY;
CREATE POLICY photos_read ON item_photo_links FOR SELECT TO troki_app USING(EXISTS(SELECT 1 FROM items WHERE id=item_id));
CREATE POLICY photos_write ON item_photo_links FOR ALL TO troki_app USING(EXISTS(SELECT 1 FROM items WHERE id=item_id AND owner_id=troki_uid())) WITH CHECK(EXISTS(SELECT 1 FROM items WHERE id=item_id AND owner_id=troki_uid()));
ALTER TABLE needs ENABLE ROW LEVEL SECURITY; ALTER TABLE needs FORCE ROW LEVEL SECURITY;
CREATE POLICY needs_read ON needs FOR SELECT TO troki_app USING(troki_system() OR owner_id=troki_uid() OR(status='OPEN' AND expires_at>now()));
CREATE POLICY needs_insert ON needs FOR INSERT TO troki_app WITH CHECK(owner_id=troki_uid());
CREATE POLICY needs_write ON needs FOR UPDATE TO troki_app USING(troki_system() OR owner_id=troki_uid()) WITH CHECK(troki_system() OR owner_id=troki_uid());
ALTER TABLE need_offers ENABLE ROW LEVEL SECURITY; ALTER TABLE need_offers FORCE ROW LEVEL SECURITY;
CREATE POLICY offers_read ON need_offers FOR SELECT TO troki_app USING(troki_system() OR seller_id=troki_uid() OR EXISTS(SELECT 1 FROM needs WHERE id=need_id AND owner_id=troki_uid()));
CREATE POLICY offers_insert ON need_offers FOR INSERT TO troki_app WITH CHECK(seller_id=troki_uid());
CREATE POLICY offers_write ON need_offers FOR UPDATE TO troki_app USING(troki_system() OR EXISTS(SELECT 1 FROM needs WHERE id=need_id AND owner_id=troki_uid()));
ALTER TABLE need_commitments ENABLE ROW LEVEL SECURITY; ALTER TABLE need_commitments FORCE ROW LEVEL SECURITY;
CREATE POLICY commitments_read ON need_commitments FOR SELECT TO troki_app USING(troki_system() OR EXISTS(SELECT 1 FROM need_offers WHERE id=offer_id));
CREATE POLICY commitments_insert ON need_commitments FOR INSERT TO troki_app WITH CHECK(EXISTS(SELECT 1 FROM needs WHERE id=need_id AND owner_id=troki_uid()));
CREATE POLICY commitments_update ON need_commitments FOR UPDATE TO troki_app USING(troki_system());

-- Supabase can grant browser roles privileges through ALTER DEFAULT PRIVILEGES.
-- Revoke explicitly: TRUNCATE is not protected by RLS.
DO $$ DECLARE web_role text; table_name text; BEGIN
  FOR web_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated')
  LOOP
    FOREACH table_name IN ARRAY ARRAY['users','auth_challenges','sessions','categories','safe_points','item_images','items','item_photo_links','needs','need_offers','need_commitments','schema_migrations']
    LOOP
      IF to_regclass('public.' || table_name) IS NOT NULL THEN
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM %I',table_name,web_role);
      END IF;
    END LOOP;
  END LOOP;
END $$;
REVOKE ALL PRIVILEGES ON users,auth_challenges,sessions,categories,safe_points,item_images,items,item_photo_links,needs,need_offers,need_commitments FROM PUBLIC;
