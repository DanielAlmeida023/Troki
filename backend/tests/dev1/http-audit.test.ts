import { describe, it, expect } from 'vitest';
import { createHandler } from '../../src/http/handler.js';
import { boundedBody, queryInput, sessionToken } from '../../src/http/context.js';
import { createContainer } from '../../src/core/container.js';
import pg from 'pg';
import { createRateLimit } from '../../src/http/rate-limit.js';
describe('Fronteras HTTP Web/Next', () => {
  const pool = new pg.Pool();
  const container = createContainer({ pool, googleClientId: 'test' });
  const handler = createHandler({
    container,
    origin: 'https://troki.example',
    secureCookies: true,
  });
  it('rechaza JSON malformado, tipo incorrecto, cuerpo grande y UTF8 inválido', async () => {
    for (const [body, type, expected] of [
      ['{', 'application/json', 400],
      ['{}', 'text/plain', 415],
      ['x'.repeat(65537), 'application/json', 413],
    ] as const) {
      const response = await handler(
        new Request('https://troki.example/api/v1/valuation/calculate', {
          method: 'POST',
          headers: { 'Content-Type': type },
          body,
        }),
      );
      expect(response.status).toBe(expected);
      expect(response.headers.get('content-type')).toContain('application/problem+json');
    }
    const response = await handler(
      new Request('https://troki.example/api/v1/valuation/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: new Uint8Array([0xff]),
      }),
    );
    expect(response.status).toBe(400);
  });
  it('limita cuerpos por bytes leídos aunque no haya Content-Length', async () => {
    const request = new Request('https://troki.example', {
      method: 'POST',
      body: new ReadableStream({
        start(c) {
          c.enqueue(new Uint8Array(3));
          c.enqueue(new Uint8Array(3));
          c.close();
        },
      }),
      duplex: 'half',
    } as RequestInit & { duplex: string });
    await expect(boundedBody(request, 5)).rejects.toMatchObject({ status: 413 });
  });
  it('rechaza parámetros duplicados y credenciales ambiguas sin usar cookiefallback', () => {
    expect(() => queryInput(new Request('https://troki.example/?page=1&page=2'))).toThrow();
    expect(() =>
      sessionToken(
        new Request('https://troki.example', {
          headers: { Authorization: 'Basic invalid', Cookie: 'troki_session=valid' },
        }),
      ),
    ).toThrow();
    expect(() =>
      sessionToken(
        new Request('https://troki.example', {
          headers: { Cookie: 'troki_session=one; troki_session=two' },
        }),
      ),
    ).toThrow();
  });
  it('rechaza origen externo y evita caché aun en errores', async () => {
    const response = await handler(
      new Request('https://troki.example/api/v1/auth/logout', {
        method: 'POST',
        headers: { Origin: 'https://evil.example' },
      }),
    );
    expect(response.status).toBe(403);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('Strict-Transport-Security')).toContain('max-age');
    expect((await handler(new Request('https://troki.example/unknown'))).status).toBe(404);
    for (const path of ['toString', 'constructor', '__proto__'])
      expect((await handler(new Request(`https://troki.example/api/v1/${path}`))).status).toBe(404);
  });
  it('responde405RFC7807 conAllow y soporta HEAD/OPTIONS sin ejecutar mutaciones', async () => {
    const wrong = await handler(
      new Request('https://troki.example/api/v1/auth/logout', { method: 'GET' }),
    );
    expect(wrong.status).toBe(405);
    expect(wrong.headers.get('Allow')).toContain('POST');
    expect(wrong.headers.get('Content-Type')).toContain('application/problem+json');
    const head = await handler(new Request('https://troki.example/health', { method: 'HEAD' }));
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
    const options = await handler(
      new Request('https://troki.example/api/v1/needs', { method: 'OPTIONS' }),
    );
    expect(options.status).toBe(204);
    expect(options.headers.get('Allow')).toContain('POST');
  });
  it('limita intentos de autenticación con memoria acotada y sin confiar en IP enviada fuera de Vercel', () => {
    let time = 0;
    const limit = createRateLimit(() => time, false);
    for (let i = 0; i < 20; i++)
      limit(
        new Request('https://troki.example/api/v1/auth/challenge', {
          method: 'POST',
          headers: { 'x-vercel-forwarded-for': String(i) },
        }),
      );
    expect(() =>
      limit(new Request('https://troki.example/api/v1/auth/challenge', { method: 'POST' })),
    ).toThrow();
    time = 60001;
    expect(() =>
      limit(new Request('https://troki.example/api/v1/auth/challenge', { method: 'POST' })),
    ).not.toThrow();
  });
});
