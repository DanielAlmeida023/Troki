import { createHash } from 'node:crypto';
import type pg from 'pg';
export interface SqlMigration {
  version: number;
  sql: string;
}
/** Existing callers can still validate/apply the frozen initial schema. */
export function migrate(pool: pg.Pool, sql: string): Promise<void> {
  return migrateAll(pool, [{ version: 1, sql }]);
}
export async function migrateAll(
  pool: pg.Pool,
  migrations: readonly SqlMigration[],
): Promise<void> {
  let previous = 0;
  for (const migration of migrations) {
    if (!Number.isSafeInteger(migration.version) || migration.version <= previous)
      throw new Error('Las migraciones deben tener versiones positivas, únicas y ascendentes.');
    previous = migration.version;
  }
  const client = await pool.connect();
  let discard = false;
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path = public, pg_catalog');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('troki-schema-migration'))");
    await client.query(
      'CREATE TABLE IF NOT EXISTS public.schema_migrations(version integer PRIMARY KEY,checksum text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())',
    );
    await client.query('ALTER TABLE public.schema_migrations ENABLE ROW LEVEL SECURITY');
    await client.query('REVOKE ALL PRIVILEGES ON public.schema_migrations FROM PUBLIC');
    for (const { version, sql } of migrations) {
      const checksumLF = createHash('sha256')
        .update(sql.replace(/\r?\n/g, '\n'))
        .digest('hex');
      const checksumCRLF = createHash('sha256')
        .update(sql.replace(/\r?\n/g, '\r\n'))
        .digest('hex');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const existing = await client.query<{ checksum: string }>(
        'SELECT checksum FROM public.schema_migrations WHERE version=$1',
        [version],
      );
      if (existing.rows[0]) {
        const stored = existing.rows[0].checksum;
        if (stored !== checksum && stored !== checksumLF && stored !== checksumCRLF)
          throw new Error('La migración aplicada fue modificada; crea una nueva migración.');
      } else {
        await client.query('SET LOCAL search_path = public, pg_catalog');
        await client.query(sql);
        await client.query('INSERT INTO public.schema_migrations(version,checksum) VALUES($1,$2)', [
          version,
          checksum,
        ]);
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      discard = true;
    }
    throw error;
  } finally {
    client.release(discard);
  }
}
