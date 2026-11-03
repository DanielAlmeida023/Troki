import { timingSafeEqual } from 'node:crypto';
import type { Container } from '../core/container.js';
import type { User } from '../modules/auth/domain/identity.js';
import { hashSecret } from '../modules/auth/IdentityAuthService.js';
import { AppError, invariant } from '../shared/contracts/error-contracts.js';
export interface HttpContext {
  container: Container;
  origin: string;
  secureCookies: boolean;
  cronSecret?: string;
}
export function equalsSecret(a: string, b: string): boolean {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export function cookieValue(request: Request, name: string): string | undefined {
  const matches = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((p) => p.trim())
    .filter((p) => p.startsWith(`${name}=`));
  invariant(matches.length <= 1, 400, 'INVALID_COOKIE', 'Cookie duplicada.');
  if (!matches[0]) return undefined;
  try {
    return decodeURIComponent(matches[0].slice(name.length + 1));
  } catch {
    throw new AppError(400, 'INVALID_COOKIE', 'Cookie inválida.');
  }
}
export function sessionToken(request: Request): string | undefined {
  const auth = request.headers.get('authorization');
  if (auth !== null) {
    invariant(/^Bearer \S+$/.test(auth), 401, 'UNAUTHENTICATED', 'Credencial bearer inválida.');
    return auth.slice(7);
  }
  return cookieValue(request, 'troki_session');
}
export async function currentUser(ctx: HttpContext, request: Request, required?: true): Promise<User>;
export async function currentUser(ctx: HttpContext, request: Request, required: false): Promise<User | undefined>;
export async function currentUser(
  ctx: HttpContext,
  request: Request,
  required = true,
): Promise<User | undefined> {
  const token = sessionToken(request);
  invariant(!required || token, 401, 'UNAUTHENTICATED', 'Inicia sesión para continuar.');
  return token ? ctx.container.auth.authenticate(token) : undefined;
}
export async function mutationUser(ctx: HttpContext, request: Request): Promise<User> {
  const user = (await currentUser(ctx, request))!;
  if (!request.headers.has('authorization')) {
    const supplied = request.headers.get('x-csrf-token');
    invariant(
      supplied && equalsSecret(supplied, hashSecret(`csrf:${sessionToken(request)!}`)),
      403,
      'INVALID_CSRF',
      'El token CSRF no es válido.',
    );
  }
  return user;
}
export function json(value: unknown, status = 200): Response {
  return Response.json(value, { status });
}
export function setCookie(
  response: Response,
  name: string,
  value: string,
  ctx: HttpContext,
  options: { expires?: Date; maxAge?: number; sameSite?: string } = {},
): void {
  response.headers.append(
    'Set-Cookie',
    `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=${options.sameSite ?? 'Lax'}${ctx.secureCookies ? '; Secure' : ''}${options.expires ? `; Expires=${options.expires.toUTCString()}` : ''}${options.maxAge !== undefined ? `; Max-Age=${options.maxAge}` : ''}`,
  );
}
export async function boundedBody(request: Request, limit: number): Promise<Uint8Array> {
  const length = request.headers.get('content-length');
  if (length !== null)
    invariant(
      /^\d+$/.test(length) && Number(length) <= limit,
      413,
      'BODY_TOO_LARGE',
      'Solicitud demasiado grande.',
    );
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new AppError(413, 'BODY_TOO_LARGE', 'Solicitud demasiado grande.');
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const output = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.byteLength;
  }
  return output;
}
export async function readJson(request: Request): Promise<unknown> {
  invariant(
    request.headers.get('content-type')?.split(';')[0]?.trim() === 'application/json',
    415,
    'UNSUPPORTED_MEDIA_TYPE',
    'Se requiere application/json.',
  );
  try {
    return JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(await boundedBody(request, 65536)),
    );
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(400, 'INVALID_JSON', 'JSON inválido.');
  }
}
export function queryInput(request: Request): Record<string, string> {
  const params = new URL(request.url).searchParams,
    result: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [key, value] of params) {
    invariant(!(key in result), 400, 'DUPLICATE_QUERY', 'Parámetro de consulta duplicado.');
    result[key] = value;
  }
  return result;
}
