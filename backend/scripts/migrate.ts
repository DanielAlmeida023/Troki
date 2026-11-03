import 'dotenv/config';
import { createPool } from '../src/shared/db/supabase-admin.js';
import { migrateAll } from '../src/shared/db/migrate.js';
import { loadMigrations } from '../src/shared/db/migration-files.js';
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL es obligatorio.');
const pool = createPool(process.env.DATABASE_URL, process.env.DATABASE_SSL === 'true');
try {
  await migrateAll(pool, await loadMigrations());
  console.log('Esquema Troki actualizado.');
} finally {
  await pool.end();
}
