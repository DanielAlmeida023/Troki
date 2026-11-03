import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { migrate, migrateAll } from '../../src/shared/db/migrate.js';
import { loadMigrations } from '../../src/shared/db/migration-files.js';
import { createPool } from '../../src/shared/db/supabase-admin.js';

export async function testDatabase(options: { initialOnly?: boolean } = {}) {
  let embedded: EmbeddedPostgres | undefined;
  let admin: pg.Pool | undefined;
  let pool: pg.Pool | undefined;
  let created = false;
  let stopped = false;
  const database = `test_${randomUUID().replaceAll('-', '')}`;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    const failures: unknown[] = [];
    try {
      await pool?.end();
    } catch (error) {
      failures.push(error);
    }
    try {
      if (created) await admin?.query(`DROP DATABASE ${database} WITH (FORCE)`);
    } catch (error) {
      failures.push(error);
    }
    try {
      await admin?.end();
    } catch (error) {
      failures.push(error);
    }
    try {
      await embedded?.stop();
    } catch (error) {
      failures.push(error);
    }
    if (failures.length)
      throw new AggregateError(failures, 'Falló la limpieza de PostgreSQL de prueba.');
  };
  try {
    let connectionString = process.env.TEST_DATABASE_URL;
    if (!connectionString) {
      await mkdir('.local', { recursive: true });
      const directory = await mkdtemp('.local/test-pg-');
      const { createServer } = await import('node:net');
      const probe = createServer();
      await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve));
      const address = probe.address();
      if (!address || typeof address === 'string') throw new Error('No test port');
      const port = address.port;
      await new Promise<void>((resolve, reject) =>
        probe.close((error) => (error ? reject(error) : resolve())),
      );
      embedded = new EmbeddedPostgres({
        databaseDir: directory,
        user: 'troki',
        password: 'troki',
        port,
        persistent: false,
        authMethod: 'scram-sha-256',
        initdbFlags: ['--encoding=UTF8', '--locale=C'],
        postgresFlags: ['-h', '127.0.0.1'],
        onLog: () => {},
        onError: () => {},
      });
      await embedded.initialise();
      await embedded.start();
      connectionString = `postgres://troki:troki@127.0.0.1:${port}/postgres`;
    }
    admin = new pg.Pool({ connectionString });
    await admin.query(`CREATE DATABASE ${database}`);
    created = true;
    const url = new URL(connectionString);
    url.pathname = `/${database}`;
    pool = createPool(url.toString());
    const sql = await readFile(new URL('../../src/shared/db/schema.sql', import.meta.url), 'utf8');
    await pool.query(`DO $$ BEGIN
      IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN NOBYPASSRLS; END IF;
      IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN NOBYPASSRLS; END IF;
      END $$;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,authenticated;`);
    await pool.query(
      'CREATE SCHEMA extensions; CREATE EXTENSION pgcrypto SCHEMA extensions; CREATE EXTENSION pg_trgm SCHEMA extensions; CREATE EXTENSION unaccent SCHEMA extensions',
    );
    if (options.initialOnly) await migrate(pool, sql);
    else await migrateAll(pool, await loadMigrations());
    return { pool, sql, url: url.toString(), stop };
  } catch (error) {
    try {
      await stop();
    } catch {
      /* Preserve the original setup failure. */
    }
    throw error;
  }
}
