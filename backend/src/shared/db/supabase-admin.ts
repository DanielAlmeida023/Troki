import pg from 'pg';
import type { Actor, IUnitOfWork, SqlClient } from './unit-of-work.js';

export class PostgresUnitOfWork implements IUnitOfWork {
  constructor(private readonly pool: pg.Pool) {}
  async run<T>(actor: Actor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const client = await this.pool.connect();
      let discard = false;
      const connectionFailed = () => {
        discard = true;
      };
      client.on('error', connectionFailed);
      try {
        await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
        await client.query('SET LOCAL ROLE troki_app');
        await client.query(`SELECT set_config('search_path', 'public,pg_catalog,' || coalesce((
          SELECT string_agg(DISTINCT quote_ident(n.nspname), ',') FROM pg_extension e
          JOIN pg_namespace n ON n.oid=e.extnamespace
          WHERE e.extname IN ('pgcrypto','pg_trgm','unaccent')
        ), 'public'), true)`);
        await client.query(
          "SELECT set_config('app.user_id', $1, true), set_config('app.system', $2, true), set_config('statement_timeout', '10000', true)",
          [actor.userId ?? '', actor.system ? 'true' : 'false'],
        );
        const result = await work(client);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        try {
          await client.query('ROLLBACK');
        } catch {
          discard = true;
        }
        const code = error instanceof Error && 'code' in error ? error.code : '';
        if (discard || !['40001', '40P01'].includes(String(code)) || attempt >= 3) throw error;
      } finally {
        client.release(discard);
        client.removeListener('error', connectionFailed);
      }
    }
  }
  async runInTransaction<T>(fn: () => Promise<T>): Promise<T> {
    return this.run({ system: true }, async () => await fn());
  }
}
export function createPool(connectionString: string, ssl = false): pg.Pool {
  const isSupabaseOrRemote =
    connectionString.includes('supabase.co') ||
    connectionString.includes('supabase.com') ||
    connectionString.includes('neon.tech');

  const requiresSsl = ssl || isSupabaseOrRemote;

  if (requiresSsl) {
    const url = new URL(connectionString);
    for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'ssl', 'uselibpqcompat'])
      url.searchParams.delete(key);
    connectionString = url.toString();
  }

  const pool = new pg.Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
    ssl: requiresSsl
      ? { rejectUnauthorized: isSupabaseOrRemote ? false : true }
      : undefined,
  });
  // pg emits idle connection failures on the pool, outside any query Promise.
  // Without a listener a transient database disconnect terminates the process.
  pool.on('error', () => {
    console.error('[troki-db] Se perdió una conexión inactiva de PostgreSQL.');
  });
  return pool;
}
