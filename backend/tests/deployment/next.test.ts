import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { randomBytes } from 'node:crypto';
import { hashSecret } from '../../src/modules/auth/IdentityAuthService.js';
import { testDatabase } from '../helpers/database.js';
describe('Artefacto Next.js de producción con PostgreSQL real', () => {
  let db: Awaited<ReturnType<typeof testDatabase>>;
  let child: ChildProcess;
  let address: string;
  let output = '';
  const token = randomBytes(32).toString('base64url');
  beforeAll(async () => {
    db = await testDatabase();
    const user = await db.pool.query<{ id: string }>(
      "INSERT INTO users(google_sub,email,full_name,is_freshman) VALUES('deployment-user','deployment@pucp.edu.pe','Alumno QA',false) RETURNING id",
    );
    await db.pool.query(
      "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",
      [hashSecret(token), user.rows[0]!.id],
    );
    const probe = createServer();
    await new Promise<void>((r) => probe.listen(0, '127.0.0.1', r));
    const net = probe.address();
    if (!net || typeof net === 'string') throw new Error('No port');
    const port = net.port;
    await new Promise<void>((r) => probe.close(() => r()));
    address = `http://127.0.0.1:${port}`;
    child = spawn(
      process.execPath,
      ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'],
      {
        windowsHide: true,
        env: {
          ...process.env,
          NEXT_TELEMETRY_DISABLED: '1',
          NODE_ENV: 'production',
          DATABASE_URL: db.url,
          GOOGLE_CLIENT_ID: 'deployment-test',
          APP_ORIGIN: 'https://troki.example',
          INTEGRATION_MODE: 'unavailable',
          STORAGE_DRIVER: 'supabase',
          SUPABASE_URL: 'https://unused.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'unused-key',
        },
      },
    );
    // The production guard requires HTTPS origin; HTTP socket is local only, use the configured public origin.
    child.stdout?.on('data', (chunk) => {
      output += String(chunk);
    });
    child.stderr?.on('data', (chunk) => {
      output += String(chunk);
    });
    for (let i = 0; i < 150; i++) {
      if (child.exitCode !== null) throw new Error(output);
      try {
        const response = await fetch(`${address}/health`);
        if (response.ok) return;
      } catch {
        /* Wait for Next to listen. */
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`Next did not start: ${output}`);
  });
  afterAll(async () => {
    if (child?.exitCode === null) {
      const ended = new Promise<void>((r) => child.once('exit', () => r()));
      child.kill('SIGTERM');
      await ended;
    }
    await db?.stop();
  });
  it('sirve los Route Handlers compilados, sesión, CSRF y errores estructurados', async () => {
    expect((await fetch(`${address}/health`)).status).toBe(200);
    const categories = await fetch(`${address}/api/v1/search/categories`);
    expect(categories.status).toBe(200);
    expect((await categories.json()).data).toHaveLength(6);
    const me = await fetch(`${address}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(me.status).toBe(200);
    expect((await me.json()).user.email).toBe('deployment@pucp.edu.pe');
    const price = await fetch(`${address}/api/v1/valuation/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'BATAS', condition: 'BUENO' }),
    });
    expect((await price.json()).unitPriceTL).toBe(36);
    const invalid = await fetch(`${address}/api/v1/valuation/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{',
    });
    expect(invalid.status).toBe(400);
    expect(invalid.headers.get('Content-Type')).toContain('application/problem+json');
    const photo = new FormData();
    photo.append('file', new Blob(['invalid-image']), 'photo.jpg');
    const uploaded = await fetch(`${address}/api/v1/items/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: photo,
    });
    expect(uploaded.status).toBe(422);
    expect((await uploaded.json()).code).toBe('INVALID_IMAGE');
  });
});
