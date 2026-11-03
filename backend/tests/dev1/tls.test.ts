import { describe, it, expect } from 'vitest';
import pg from 'pg';
import { createPool } from '../../src/shared/db/supabase-admin.js';
describe('TLS obligatorio sin downgrade por URL', () => {
  it.each(['sslmode=disable', 'sslmode=no-verify', 'ssl=true&sslmode=require'])(
    'mantiene validación de certificado para %s',
    async (query) => {
      const pool = createPool(`postgres://user:password@example.invalid/troki?${query}`, true);
      const client = new pg.Client(pool.options);
      expect((client as unknown as { ssl: unknown }).ssl).toEqual({ rejectUnauthorized: true });
      await pool.end();
    },
  );
});
