-- Excluir publicaciones propias antes de contar y paginar, sin modificar migraciones aplicadas.
DO $migration$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('troki_search.catalog_page(text,timestamptz,text,text,text,text,text,integer,integer,integer,integer,integer)'::regprocedure) INTO definition;
  IF position('  normalized_query :=' IN definition) = 0 THEN RAISE EXCEPTION 'No se encontró la función de búsqueda esperada'; END IF;
  definition := replace(definition, '  normalized_query :=', $patch$  IF p_kind='items' THEN
    predicate_sql := predicate_sql || ' AND i.owner_id IS DISTINCT FROM nullif(current_setting(''app.user_id'',true),'''')::uuid';
  END IF;
  normalized_query :=$patch$);
  EXECUTE definition;
END $migration$;
