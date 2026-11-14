import { readFile } from 'node:fs/promises';
import type { SqlMigration } from './migrate.js';

/** Deployment/CLI manifest; existing migrations are never rewritten. */
export async function loadMigrations(): Promise<SqlMigration[]> {
  return [
    { version: 1, sql: await readFile(new URL('./schema.sql', import.meta.url), 'utf8') },
    {
      version: 2,
      sql: await readFile(new URL('./migrations/002-audit-integrity.sql', import.meta.url), 'utf8'),
    },
    {
      version: 3,
      sql: await readFile(
        new URL('./migrations/003-public-search-projection.sql', import.meta.url),
        'utf8',
      ),
    },
    {
      version: 4,
      sql: await readFile(
        new URL('./migrations/004-dev2-financial-coordination.sql', import.meta.url),
        'utf8',
      ),
    },
    {
      version: 5,
      sql: await readFile(
        new URL('./migrations/005-dev2-hardening-and-integrity.sql', import.meta.url),
        'utf8',
      ),
    },
    {
      version: 6,
      sql: await readFile(
        new URL('./migrations/006-reconcile-schema-repositories.sql', import.meta.url),
        'utf8',
      ),
    },
    {
      version: 7,
      sql: await readFile(
        new URL('./migrations/007-milestone2-persistence-and-filtering.sql', import.meta.url),
        'utf8',
      ),
    },
    {
      version: 8,
      sql: await readFile(
        new URL('./migrations/008-allow-item-deletion.sql', import.meta.url),
        'utf8',
      ),
    },
  ];
}
