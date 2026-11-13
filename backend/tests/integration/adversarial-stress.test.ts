import { describe, it, expect, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { problemResponse, createHandler } from '../../src/http/handler.js';
import { AppError } from '../../src/shared/contracts/error-contracts.js';
import { testClient } from '../helpers/http.js';
import { createContainer, PostgresContainer } from '../../src/core/container.js';

describe('Adversarial Stress Testing & RFC 7807 Compliance (Milestone 1)', () => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  const FORBIDDEN_LEAK_PATTERNS = [
    /\bSELECT\b/i,
    /\bINSERT\s+INTO\b/i,
    /\bUPDATE\s+\w+\s+SET\b/i,
    /\bDELETE\s+FROM\b/i,
    /\bDROP\s+TABLE\b/i,
    /\bchecked_in_buyer_at\b/,
    /\bchecked_in_seller_at\b/,
    /\bfallback_code\b/,
    /\bsafe_point_id\b/,
    /\bpassword_hash\b/,
    /\bMaxSecurity\b/,
    /postgres(?:ql)?:\/\//,
    /at\s+(?:Object\.)?[A-Za-z0-9_.]+\s+\(/,
    /node:internal/,
    /[a-zA-Z]:\\[A-Za-z0-9_.\\]+/,
    /\/home\/[A-Za-z0-9_.\/]+/,
    /\.ts:\d+:\d+/,
    /\.js:\d+:\d+/,
  ];

  function assertZeroLeakage(rawResponseBody: string, context: string) {
    for (const pattern of FORBIDDEN_LEAK_PATTERNS) {
      const match = rawResponseBody.match(pattern);
      if (match) {
        throw new Error(
          `[DATA LEAKAGE DETECTED in ${context}] Found forbidden pattern ${pattern.toString()}: "${match[0]}" in response body:\n${rawResponseBody}`,
        );
      }
    }
  }

  function assertRfc7807Compliance(response: Response, jsonBody: any, expectedStatus: number, expectedCode: string) {
    expect(response.status).toBe(expectedStatus);
    expect(response.headers.get('Content-Type')).toContain('application/problem+json');
    expect(response.headers.get('Cache-Control')).toBe('no-store');

    const traceIdHeader = response.headers.get('X-Trace-Id');
    expect(traceIdHeader).toBeDefined();
    expect(traceIdHeader).toMatch(uuidRegex);

    expect(jsonBody.status).toBe(expectedStatus);
    expect(jsonBody.code).toBe(expectedCode);
    expect(jsonBody.title).toBe(expectedCode);
    expect(jsonBody.type).toBe(`https://troki.app/errors/${expectedCode.toLowerCase().replaceAll('_', '-')}`);
    expect(jsonBody.traceId).toBe(traceIdHeader);
    expect(typeof jsonBody.detail).toBe('string');
    expect(jsonBody.detail.length).toBeGreaterThan(0);
    expect(jsonBody.instance).toBeDefined();
    expect(new Date(jsonBody.timestamp).toISOString()).toBe(jsonBody.timestamp);
  }

  describe('1. Adversarial PostgreSQL Error Injections (Zero Data Leakage)', () => {
    const rawPgAttacks = [
      {
        name: '42703 undefined_column with table, column, and SQL injection snippet',
        error: Object.assign(
          new Error('column "checked_in_buyer_at" of relation "escrows" does not exist in query: SELECT checked_in_buyer_at, fallback_code FROM escrows WHERE safe_point_id = \'123\''),
          {
            code: '42703',
            table: 'escrows',
            column: 'checked_in_buyer_at',
            file: 'parse_relation.c',
            line: '3379',
            routine: 'errorMissingColumn',
            internalQuery: 'SELECT checked_in_buyer_at FROM escrows',
          },
        ),
        expectedStatus: 500,
        expectedCode: 'INTERNAL_ERROR',
      },
      {
        name: '42P01 undefined_table with relation and schema leak',
        error: Object.assign(
          new Error('relation "user_badges" does not exist in schema "public" for query SELECT * FROM user_badges'),
          {
            code: '42P01',
            schema: 'public',
            table: 'user_badges',
          },
        ),
        expectedStatus: 500,
        expectedCode: 'INTERNAL_ERROR',
      },
      {
        name: '42601 syntax_error with embedded sensitive user query and credentials',
        error: Object.assign(
          new Error('syntax error at or near "SELECT" in query: SELECT password_hash, token FROM users WHERE email=\'secret@pucp.edu.pe\''),
          {
            code: '42601',
            position: '1',
          },
        ),
        expectedStatus: 500,
        expectedCode: 'INTERNAL_ERROR',
      },
      {
        name: '42883 undefined_function with trigger name leak',
        error: Object.assign(
          new Error('function troki_sync_meeting_safe_point() does not exist in pg_proc'),
          {
            code: '42883',
            routine: 'ParseFuncOrColumn',
          },
        ),
        expectedStatus: 500,
        expectedCode: 'INTERNAL_ERROR',
      },
      {
        name: '23505 unique_violation with sensitive constraint and credit card number in detail',
        error: Object.assign(
          new Error('duplicate key value violates unique constraint "uq_user_badges_user_badge"'),
          {
            code: '23505',
            table: 'user_badges',
            constraint: 'uq_user_badges_user_badge',
            detail: 'Key (user_id, badge_id)=(123, 456) already exists. Sensitive safe_point_id=PUCP-01',
          },
        ),
        expectedStatus: 409,
        expectedCode: 'PERSISTENCE_CONFLICT',
      },
      {
        name: '23503 foreign_key_violation with table, key and detail leak',
        error: Object.assign(
          new Error('insert or update on table "escrows" violates foreign key constraint "escrows_safe_point_id_fkey"'),
          {
            code: '23503',
            table: 'escrows',
            constraint: 'escrows_safe_point_id_fkey',
            detail: 'Key (safe_point_id)=(invalid-safe-point) is not present in table "safe_points".',
          },
        ),
        expectedStatus: 409,
        expectedCode: 'PERSISTENCE_CONFLICT',
      },
      {
        name: '23514 check_violation with expression containing column name',
        error: Object.assign(
          new Error('new row for relation "wallets" violates check constraint "wallets_balance_check"'),
          {
            code: '23514',
            table: 'wallets',
            constraint: 'wallets_balance_check',
            detail: 'Failing row contains (balance = -10, user_id = 999).',
          },
        ),
        expectedStatus: 409,
        expectedCode: 'PERSISTENCE_CONFLICT',
      },
      {
        name: '23502 not_null_violation with column name',
        error: Object.assign(
          new Error('null value in column "fallback_code" of relation "escrows" violates not-null constraint'),
          {
            code: '23502',
            column: 'fallback_code',
            table: 'escrows',
          },
        ),
        expectedStatus: 400,
        expectedCode: 'BAD_REQUEST',
      },
      {
        name: '22P02 invalid_text_representation with SQL injection exploit string',
        error: Object.assign(
          new Error('invalid input syntax for type uuid: "\'; DROP TABLE escrows; SELECT * FROM users; --"'),
          {
            code: '22P02',
          },
        ),
        expectedStatus: 400,
        expectedCode: 'BAD_REQUEST',
      },
      {
        name: '22001 string_data_right_truncation with payload leak',
        error: Object.assign(
          new Error('value too long for type character varying(20): "SUPER_LONG_SECRET_PAYLOAD_HERE"'),
          {
            code: '22001',
          },
        ),
        expectedStatus: 400,
        expectedCode: 'BAD_REQUEST',
      },
      {
        name: '22003 numeric_value_out_of_range',
        error: Object.assign(
          new Error('integer out of range for column "infraction_count"'),
          {
            code: '22003',
          },
        ),
        expectedStatus: 400,
        expectedCode: 'BAD_REQUEST',
      },
      {
        name: '22007 invalid_datetime_format with column checked_in_buyer_at',
        error: Object.assign(
          new Error('invalid input syntax for type timestamp: "bad-date" for column checked_in_buyer_at'),
          {
            code: '22007',
          },
        ),
        expectedStatus: 400,
        expectedCode: 'BAD_REQUEST',
      },
      {
        name: '28P01 password_authentication_failed with connection credentials',
        error: Object.assign(
          new Error('password authentication failed for user "postgres" with password="MaxSecurity_023_TRoki" at postgresql://postgres:MaxSecurity_023_TRoki@db.supabase.co:5432/troki'),
          {
            code: '28P01',
            severity: 'FATAL',
          },
        ),
        expectedStatus: 500,
        expectedCode: 'INTERNAL_ERROR',
      },
      {
        name: '57014 statement_timeout canceled query',
        error: Object.assign(
          new Error('canceling statement due to statement timeout while executing SELECT * FROM audit_logs'),
          {
            code: '57014',
          },
        ),
        expectedStatus: 503,
        expectedCode: 'SERVICE_UNAVAILABLE',
      },
      {
        name: '40001 serialization_failure in transaction',
        error: Object.assign(
          new Error('could not serialize access due to read/write dependencies among transactions on table escrows'),
          {
            code: '40001',
          },
        ),
        expectedStatus: 503,
        expectedCode: 'SERVICE_UNAVAILABLE',
      },
      {
        name: '40P01 deadlock_detected on table meetings and escrows',
        error: Object.assign(
          new Error('deadlock detected on relation escrows waiting for ShareLock'),
          {
            code: '40P01',
          },
        ),
        expectedStatus: 503,
        expectedCode: 'SERVICE_UNAVAILABLE',
      },
      {
        name: '53300 too_many_connections pool exhaustion',
        error: Object.assign(
          new Error('remaining connection slots are reserved for non-replication superuser connections'),
          {
            code: '53300',
          },
        ),
        expectedStatus: 503,
        expectedCode: 'SERVICE_UNAVAILABLE',
      },
      {
        name: 'ECONNREFUSED network database connection refused',
        error: Object.assign(
          new Error('connect ECONNREFUSED 127.0.0.1:5432 at postgresql://user:pass@127.0.0.1:5432/troki'),
          {
            code: 'ECONNREFUSED',
            address: '127.0.0.1',
            port: 5432,
          },
        ),
        expectedStatus: 503,
        expectedCode: 'SERVICE_UNAVAILABLE',
      },
    ];

    for (const attack of rawPgAttacks) {
      it(`blocks leakage for ${attack.name}`, async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const request = new Request('http://localhost:3000/api/v1/escrows/request', { method: 'POST' });

        const response = problemResponse(attack.error, request);
        const rawText = await response.clone().text();
        const json = await response.json();

        assertZeroLeakage(rawText, attack.name);
        assertRfc7807Compliance(response, json, attack.expectedStatus, attack.expectedCode);

        if (attack.expectedStatus >= 500) {
          expect(consoleSpy).toHaveBeenCalled();
          const logs = consoleSpy.mock.calls.map((c) => c.join(' ')).join('\n');
          expect(logs).toContain(json.traceId);
        }

        consoleSpy.mockRestore();
      });
    }
  });

  describe('2. Stack Trace and Host Path Purge Stress', () => {
    it('strips deep stack traces with Windows/Linux paths and internal runtime frames', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const deepError = new Error('Catastrophic failure in transaction manager');
      deepError.stack = [
        'Error: Catastrophic failure in transaction manager',
        '    at PostgresUnitOfWork.execute (C:\\Users\\Acer\\Desktop\\Estudio\\Proyectos\\Innovacion_ambiental\\troki-repo\\backend\\src\\shared\\db\\supabase-admin.ts:45:12)',
        '    at PostgresTransactionalEscrowPort.createEscrow (/home/deploy/troki-repo/backend/src/modules/escrow/PostgresTransactionalEscrowPort.ts:88:20)',
        '    at processTicksAndRejections (node:internal/process/task_queues:95:5)',
        '    at async handleRoute (C:\\Users\\Acer\\Desktop\\Estudio\\Proyectos\\backend\\src\\runtime.ts:88:12)',
      ].join('\n');

      const request = new Request('http://localhost:3000/api/v1/escrow/create', { method: 'POST' });
      const response = problemResponse(deepError, request);
      const rawText = await response.clone().text();
      const json = await response.json();

      assertZeroLeakage(rawText, 'Deep Stack Trace');
      expect(rawText).not.toContain('PostgresUnitOfWork');
      expect(rawText).not.toContain('PostgresTransactionalEscrowPort');
      expect(rawText).not.toContain('handleRoute');
      expect(json.status).toBe(500);
      expect(json.code).toBe('INTERNAL_ERROR');
      expect(json.detail).toBe(`Ocurrió un error interno en el servidor. (Código de referencia: ${json.traceId})`);

      consoleSpy.mockRestore();
    });

    it('strips multiline error messages containing fake stack traces and credentials', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const fakeStackMessageError = new Error(
        'Database connection failed:\n  at Connection.connect (C:\\secret\\db.ts:1)\n  Connecting to postgres://postgres:MaxSecurity_023_TRoki@db.supabase.co:5432/postgres\n  SELECT * FROM users;',
      );

      const request = new Request('http://localhost:3000/api/v1/users/me', { method: 'GET' });
      const response = problemResponse(fakeStackMessageError, request);
      const rawText = await response.clone().text();
      const json = await response.json();

      assertZeroLeakage(rawText, 'Fake Stack in Message');
      expect(json.detail).not.toContain('MaxSecurity');
      expect(json.detail).not.toContain('db.supabase.co');
      expect(json.detail).not.toContain('SELECT');

      consoleSpy.mockRestore();
    });
  });

  describe('3. Pathological and Non-Standard Error Invocations', () => {
    it('safely handles non-Error primitive throws without crashing or leaking', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const primitives = [
        'Malicious string: SELECT * FROM escrows WHERE safe_point_id = 1',
        1337,
        null,
        undefined,
        false,
        true,
        Symbol('secret_token_symbol'),
        BigInt(9007199254740991),
      ];

      for (const primitive of primitives) {
        const request = new Request('http://localhost:3000/api/v1/items', { method: 'GET' });
        const response = problemResponse(primitive, request);
        const rawText = await response.clone().text();
        const json = await response.json();

        assertZeroLeakage(rawText, `Primitive ${String(primitive)}`);
        assertRfc7807Compliance(response, json, 500, 'INTERNAL_ERROR');
        expect(json.detail).toContain(json.traceId);
        expect(consoleSpy).toHaveBeenCalled();
      }

      consoleSpy.mockRestore();
    });

    it('handles self-referential / circular error objects without infinite recursion', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const circularError: any = new Error('Circular structure error');
      circularError.self = circularError;
      circularError.nested = { parent: circularError };

      const request = new Request('http://localhost:3000/api/v1/items', { method: 'GET' });
      const response = problemResponse(circularError, request);
      const rawText = await response.clone().text();
      const json = await response.json();

      assertRfc7807Compliance(response, json, 500, 'INTERNAL_ERROR');
      expect(json.detail).toContain(json.traceId);
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it('safely isolates large binary buffers and crypto keys attached to errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const errorWithBuffer: any = new Error('Memory allocation fault');
      errorWithBuffer.secretKey = randomBytes(32).toString('hex');
      errorWithBuffer.rawDump = Buffer.alloc(1024 * 64, 0x41); // 64KB buffer of 'AAAA...'

      const request = new Request('http://localhost:3000/api/v1/wallet/balance', { method: 'GET' });
      const response = problemResponse(errorWithBuffer, request);
      const rawText = await response.clone().text();
      const json = await response.json();

      assertRfc7807Compliance(response, json, 500, 'INTERNAL_ERROR');
      expect(rawText).not.toContain(errorWithBuffer.secretKey);
      expect(rawText).not.toContain('AAAA');

      consoleSpy.mockRestore();
    });

    it('handles throwing getters on error properties without masking error response', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const evilError = new Error('Error with toxic property');
      Object.defineProperty(evilError, 'somePoisonProperty', {
        get() {
          throw new Error('Getter detonated!');
        },
      });

      const request = new Request('http://localhost:3000/api/v1/search', { method: 'GET' });
      const response = problemResponse(evilError, request);
      const json = await response.json();

      assertRfc7807Compliance(response, json, 500, 'INTERNAL_ERROR');

      consoleSpy.mockRestore();
    });
  });

  describe('4. Log Correlation and Traceability Verification', () => {
    it('emits identical traceId in HTTP header, JSON body, and server console.error', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const unhandledError = new Error('Unhandled domain boundary crash');
      const request = new Request('http://localhost:3000/api/v1/escrows/request', { method: 'POST' });

      const response = problemResponse(unhandledError, request);
      const json = await response.json();
      const headerTraceId = response.headers.get('X-Trace-Id');

      expect(json.traceId).toBe(headerTraceId);
      expect(consoleSpy).toHaveBeenCalled();

      const loggedCalls = consoleSpy.mock.calls.map((call) => call.join(' ')).join('\n');
      expect(loggedCalls).toContain(`[INTERNAL_ERROR ${json.traceId}]`);
      expect(loggedCalls).toContain('POST /api/v1/escrows/request');

      consoleSpy.mockRestore();
    });

    it('does NOT emit console.error for expected 4xx client errors to prevent log pollution', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      // 409 Persistence conflict
      const conflictError = Object.assign(new Error('duplicate key'), { code: '23505' });
      const req1 = new Request('http://localhost:3000/api/v1/items', { method: 'POST' });
      problemResponse(conflictError, req1);
      expect(consoleSpy).not.toHaveBeenCalled();

      // 400 Bad Request
      const badReqError = Object.assign(new Error('bad uuid'), { code: '22P02' });
      const req2 = new Request('http://localhost:3000/api/v1/items', { method: 'GET' });
      problemResponse(badReqError, req2);
      expect(consoleSpy).not.toHaveBeenCalled();

      // 422 AppError
      const appClientError = new AppError(422, 'INVALID_AMOUNT', 'El monto no es válido.');
      const req3 = new Request('http://localhost:3000/api/v1/wallet/transfer', { method: 'POST' });
      problemResponse(appClientError, req3);
      expect(consoleSpy).not.toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe('5. High-Volume Concurrency & Stress Load', () => {
    it('executes 500 concurrent error responses generating 500 unique traceIds without collision or state leak', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const count = 500;
      const requests = Array.from({ length: count }, (_, i) => {
        const errorTypes = [
          Object.assign(new Error(`pg error ${i} checked_in_buyer_at`), { code: '42703' }),
          Object.assign(new Error(`conflict ${i} user_badges`), { code: '23505' }),
          Object.assign(new Error(`timeout ${i}`), { code: '57014' }),
          Object.assign(new Error(`syntax ${i}`), { code: '22P02' }),
          new Error(`crash ${i} with stack at C:\\Users\\Acer\\file.ts:1:1`),
          `primitive error ${i}`,
        ];
        const error = errorTypes[i % errorTypes.length];
        const request = new Request(`http://localhost:3000/api/v1/stress/${i}`, { method: 'GET' });
        return { error, request };
      });

      const traceIds = new Set<string>();
      const promises = requests.map(async ({ error, request }) => {
        const response = problemResponse(error, request);
        const json = await response.json();
        traceIds.add(json.traceId);

        const raw = JSON.stringify(json);
        assertZeroLeakage(raw, 'Concurrency stress');
        return json;
      });

      const results = await Promise.all(promises);
      expect(results).toHaveLength(count);
      expect(traceIds.size).toBe(count); // Zero collisions across 500 concurrent errors

      consoleSpy.mockRestore();
    });
  });
});
