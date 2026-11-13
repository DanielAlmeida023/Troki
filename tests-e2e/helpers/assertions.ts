import assert from 'node:assert/strict';

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  [key: string]: unknown;
}

export interface ApiResponse<T = any> {
  status: number;
  ok: boolean;
  headers: Headers;
  data: T;
  rawText: string;
}

/**
 * Asserts that the response body does not leak internal SQL, table names,
 * stack traces, or server internals (RFC 7807 Sanitization Invariant).
 */
export function assertSanitized(rawText: string): void {
  if (!rawText || typeof rawText !== 'string') return;

  const forbiddenPatterns = [
    /column\s+["']?[a-zA-Z0-9_]+["']?\s+does not exist/i,
    /relation\s+["']?[a-zA-Z0-9_]+["']?\s+does not exist/i,
    /syntax error at or near/i,
    /\bPostgresError\b/i,
    /\bpg_catalog\b/i,
    /\bat file:\/\/\/.*:\d+:\d+\b/,
    /node_modules[\\/]/i,
    /UnhandledPromiseRejection/i,
  ];

  for (const pattern of forbiddenPatterns) {
    assert(
      !pattern.test(rawText),
      `[SECURITY INVARIANT VIOLATION] Response leaks raw backend internals or SQL: ${rawText.slice(0, 300)}`,
    );
  }
}

/**
 * Asserts that the response conforms to RFC 7807 Problem Details.
 */
export function assertProblem(
  response: ApiResponse<ProblemDetails>,
  expectedCode?: string,
  expectedStatus?: number,
): void {
  assertSanitized(response.rawText);

  if (expectedStatus !== undefined) {
    assert.equal(
      response.status,
      expectedStatus,
      `Expected HTTP status ${expectedStatus} but received ${response.status}. Body: ${response.rawText.slice(0, 200)}`,
    );
  }

  const problem = response.data;
  assert(problem && typeof problem === 'object', 'Expected response body to be a JSON object');
  assert(typeof problem.title === 'string' && problem.title.length > 0, 'Problem details must include title');
  assert(typeof problem.detail === 'string' && problem.detail.length > 0, 'Problem details must include human-readable detail');

  if (expectedCode !== undefined) {
    const actualCode = problem.code ?? problem.title;
    assert.equal(
      actualCode,
      expectedCode,
      `Expected problem code "${expectedCode}" but received "${actualCode}". Detail: ${problem.detail}`,
    );
  }
}

/**
 * Asserts that the response is successful (2xx).
 */
export function assertSuccess<T = any>(
  response: ApiResponse<T>,
  expectedStatus?: number,
): void {
  assertSanitized(response.rawText);
  if (expectedStatus !== undefined) {
    assert.equal(
      response.status,
      expectedStatus,
      `Expected HTTP status ${expectedStatus} but received ${response.status}. Body: ${response.rawText.slice(0, 200)}`,
    );
  } else {
    assert(
      response.ok,
      `Expected HTTP 2xx success but received ${response.status}. Body: ${response.rawText.slice(0, 200)}`,
    );
  }
}
