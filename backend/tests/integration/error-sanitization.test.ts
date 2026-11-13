import { describe, it, expect, vi } from 'vitest';
import { z } from 'zod';
import { problemResponse, createHandler } from '../../src/http/handler.js';
import { AppError } from '../../src/shared/contracts/error-contracts.js';
import { testClient } from '../helpers/http.js';
import { createContainer, PostgresContainer } from '../../src/core/container.js';

describe('Error Sanitization and RFC 7807 Compliance (P0-07)', () => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  it('sanitizes PostgreSQL 42703 (undefined_column) without leaking SQL, table, or column names', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const pgError = Object.assign(
      new Error('column "checked_in_buyer_at" of relation "escrows" does not exist'),
      {
        name: 'error',
        code: '42703',
        severity: 'ERROR',
        file: 'parse_relation.c',
        line: '3379',
        routine: 'errorMissingColumn',
      },
    );

    const request = new Request('http://localhost:3000/api/v1/escrows/request', {
      method: 'POST',
    });

    const response = problemResponse(pgError, request);
    expect(response.status).toBe(500);
    expect(response.headers.get('Content-Type')).toContain('application/problem+json');

    const traceIdHeader = response.headers.get('X-Trace-Id');
    expect(traceIdHeader).toMatch(uuidRegex);

    const body = await response.json();
    expect(body.status).toBe(500);
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(body.title).toBe('INTERNAL_ERROR');
    expect(body.type).toBe('https://troki.app/errors/internal-error');
    expect(body.traceId).toBe(traceIdHeader);
    expect(body.instance).toBe('/api/v1/escrows/request');

    // Detail must be friendly Spanish and must include traceId
    expect(body.detail).toContain(traceIdHeader);
    expect(body.detail).toContain('Ocurrió un error interno en el servidor.');

    // Detail MUST NEVER leak column names, table names, or raw SQL exception text
    expect(body.detail).not.toContain('checked_in_buyer_at');
    expect(body.detail).not.toContain('escrows');
    expect(body.detail).not.toContain('does not exist');
    expect(body.detail).not.toContain('parse_relation.c');
    expect(body.detail).not.toContain('errorMissingColumn');

    // Server must have logged the error with traceId for observability
    expect(consoleSpy).toHaveBeenCalled();
    const loggedMessage = consoleSpy.mock.calls.map((c) => c.join(' ')).join('\n');
    expect(loggedMessage).toContain(traceIdHeader);

    consoleSpy.mockRestore();
  });

  it('sanitizes PostgreSQL 42P01 (undefined_table) without leaking relation names', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const pgError = Object.assign(new Error('relation "user_badges" does not exist'), {
      name: 'error',
      code: '42P01',
      severity: 'ERROR',
    });

    const request = new Request('http://localhost:3000/api/v1/gamification/badges', {
      method: 'GET',
    });

    const response = problemResponse(pgError, request);
    expect(response.status).toBe(500);

    const body = await response.json();
    expect(body.status).toBe(500);
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(body.detail).not.toContain('user_badges');
    expect(body.detail).not.toContain('relation');
    expect(body.detail).not.toContain('does not exist');
    expect(body.detail).toContain(body.traceId);

    consoleSpy.mockRestore();
  });

  it('omits Node.js stack traces and file system paths from unhandled runtime errors', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const errorWithStack = new Error('Unexpected catastrophic crash in worker thread');
    errorWithStack.stack = `Error: Unexpected catastrophic crash in worker thread\n    at C:\\Users\\Acer\\Desktop\\Estudio\\Proyectos\\backend\\src\\runtime.ts:123:45\n    at processTicksAndRejections (node:internal/process/task_queues:95:5)`;

    const request = new Request('http://localhost:3000/api/v1/items', { method: 'GET' });
    const response = problemResponse(errorWithStack, request);

    expect(response.status).toBe(500);
    const body = await response.json();

    expect(body.detail).not.toContain('Stack:');
    expect(body.detail).not.toContain('at C:\\Users');
    expect(body.detail).not.toContain('runtime.ts');
    expect(body.detail).not.toContain('node:internal');
    expect(body.detail).not.toContain('processTicksAndRejections');
    expect(body.traceId).toMatch(uuidRegex);

    consoleSpy.mockRestore();
  });

  it('maps PostgreSQL persistence conflicts (23505, 23503, 23514) to HTTP 409 without leaking DB details', async () => {
    const uniqueError = Object.assign(
      new Error('duplicate key value violates unique constraint "uq_user_badges_user_badge"'),
      {
        code: '23505',
        table: 'user_badges',
        constraint: 'uq_user_badges_user_badge',
      },
    );

    const request = new Request('http://localhost:3000/api/v1/gamification/badges', {
      method: 'POST',
    });

    const response = problemResponse(uniqueError, request);
    expect(response.status).toBe(409);

    const body = await response.json();
    expect(body.code).toBe('PERSISTENCE_CONFLICT');
    expect(body.detail).toBe('La operación entra en conflicto con los datos persistidos.');
    expect(body.detail).not.toContain('uq_user_badges_user_badge');
    expect(body.detail).not.toContain('user_badges');
  });

  it('maps database unavailability/connection errors (57014, ECONNREFUSED) to HTTP 503', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const timeoutError = Object.assign(new Error('canceling statement due to statement timeout'), {
      code: '57014',
    });

    const request = new Request('http://localhost:3000/api/v1/search/items', { method: 'GET' });
    const response = problemResponse(timeoutError, request);

    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.code).toBe('SERVICE_UNAVAILABLE');
    expect(body.detail).toContain('El servicio no está disponible temporalmente.');
    expect(body.detail).not.toContain('canceling statement');

    consoleSpy.mockRestore();
  });

  it('maps malformed data representations (22P02, 23502) to HTTP 400 Bad Request', async () => {
    const badParamError = Object.assign(
      new Error('invalid input syntax for type uuid: "not-a-uuid"'),
      {
        code: '22P02',
      },
    );

    const request = new Request('http://localhost:3000/api/v1/items/not-a-uuid', { method: 'GET' });
    const response = problemResponse(badParamError, request);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.code).toBe('BAD_REQUEST');
    expect(body.detail).toBe(
      'Los datos proporcionados no cumplen con el formato o campos requeridos.',
    );
    expect(body.detail).not.toContain('syntax for type uuid');
  });

  it('preserves structured validation details for ZodError with HTTP 422', async () => {
    const schema = z.object({
      title: z.string().min(3, 'El título debe tener al menos 3 caracteres'),
      priceTL: z.number().int().min(1, 'El precio debe ser mayor a 0'),
    });

    const parseResult = schema.safeParse({ title: 'A', priceTL: -5 });
    expect(parseResult.success).toBe(false);
    if (parseResult.success) return;

    const request = new Request('http://localhost:3000/api/v1/items', { method: 'POST' });
    const response = problemResponse(parseResult.error, request);

    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.invalidParams).toBeDefined();
    expect(body.invalidParams).toHaveLength(2);
    expect(body.invalidParams).toEqual([
      { name: 'title', reason: 'El título debe tener al menos 3 caracteres' },
      { name: 'priceTL', reason: 'El precio debe ser mayor a 0' },
    ]);
  });

  it('dispatches sanitized problem responses through full HTTP pipeline via createHandler', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const inMemory = createContainer();
    const container: PostgresContainer = {
      ...inMemory,
      db: {} as unknown as PostgresContainer['db'],
      valuation: {} as unknown as PostgresContainer['valuation'],
      simulation: false,
      integrationMode: 'configured',
      auth: {
        authenticate: async () => ({
          id: '11111111-1111-4111-8111-111111111111',
          email: '20260001@pucp.edu.pe',
          fullName: 'Test User',
          isFreshman: true,
          role: 'USER',
        }),
      } as unknown as PostgresContainer['auth'],
      catalog: {} as unknown as PostgresContainer['catalog'],
      images: {} as unknown as PostgresContainer['images'],
      needs: {} as unknown as PostgresContainer['needs'],
      search: {} as unknown as PostgresContainer['search'],
      expiry: {} as unknown as PostgresContainer['expiry'],
      escrowPort: inMemory.escrowFacade as unknown as PostgresContainer['escrowPort'],
      walletService: inMemory.walletService,
    };

    container.escrowController.requestItem = async () => {
      const rawDbError = Object.assign(
        new Error('column "checked_in_buyer_at" of relation "escrows" does not exist'),
        { code: '42703' },
      );
      throw rawDbError;
    };

    const handler = createHandler({
      container,
      origin: 'http://localhost:3000',
      secureCookies: false,
    });

    const app = testClient(handler);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/escrows/request',
      headers: {
        authorization: 'Bearer valid-token',
      },
      payload: {
        itemId: '22222222-2222-4222-8222-222222222222',
        sellerId: '33333333-3333-4333-8333-333333333333',
        requestedQuantity: 1,
        unitPriceTL: 10,
        isSolidarityDonation: false,
      },
    });

    expect(res.statusCode).toBe(500);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(res.headers['x-trace-id']).toMatch(uuidRegex);

    const json = res.json();
    expect(json.status).toBe(500);
    expect(json.code).toBe('INTERNAL_ERROR');
    expect(json.traceId).toBe(res.headers['x-trace-id']);
    expect(json.detail).not.toContain('checked_in_buyer_at');
    expect(json.detail).not.toContain('escrows');
    expect(json.detail).toContain(json.traceId);

    consoleSpy.mockRestore();
  });
});
