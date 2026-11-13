import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';
import { authRoute } from '../modules/auth/auth.routes.js';
import { catalogRoute } from '../modules/catalog/catalog.routes.js';
import { needsRoute } from '../modules/needs/needs.routes.js';
import { searchRoute } from '../modules/search/search.routes.js';
import { valuationRoute } from '../modules/valuation/valuation.routes.js';
import { walletRoute } from '../modules/wallet/wallet.routes.js';
import { escrowRoute } from '../modules/escrow/escrow.routes.js';
import { coordinationRoute } from '../modules/coordination/coordination.routes.js';
import { verificationRoute } from '../modules/verification/verification.routes.js';
import { gamificationRoute } from '../modules/gamification/gamification.routes.js';
import { governanceRoute } from '../modules/governance/governance.routes.js';
import {
  AppError,
  invariant,
  type ProblemDetails,
  type ProblemDetailsInvalidParam,
} from '../shared/contracts/error-contracts.js';
import { equalsSecret, json, type HttpContext } from './context.js';
import { createRateLimit } from './rate-limit.js';
import { allowedMethods } from './methods.js';
function parseSafeUrl(rawUrl: string, baseOrigin?: string): URL {
  try {
    return new URL(rawUrl);
  } catch {
    return new URL(rawUrl, baseOrigin || 'http://localhost:3000');
  }
}

export function problemResponse(error: unknown, request: Request, baseOrigin?: string): Response {
  const traceId = randomUUID();
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let detail: string;
  let invalidParams: ProblemDetailsInvalidParam[] | undefined = undefined;

  const pathname = parseSafeUrl(request.url, baseOrigin).pathname;

  if (error instanceof AppError) {
    status = error.status;
    code = error.code;
    detail = error.message;
    if (status >= 500) {
      console.error(
        `[INTERNAL_ERROR ${traceId}] [APP_SERVER_ERROR] ${request.method} ${pathname}:`,
        error,
      );
      detail = `${error.message} (Código de referencia: ${traceId})`;
    }
  } else if (error instanceof ZodError) {
    status = 422;
    code = 'VALIDATION_ERROR';
    detail = error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
    invalidParams = error.issues.map((i) => ({
      name: i.path.join('.') || 'body',
      reason: i.message,
    }));
  } else if (error instanceof Error) {
    const errCode = 'code' in error ? String((error as { code?: unknown }).code) : undefined;

    if (errCode && ['23505', '23503', '23514'].includes(errCode)) {
      status = 409;
      code = 'PERSISTENCE_CONFLICT';
      detail = 'La operación entra en conflicto con los datos persistidos.';
    } else if (errCode && ['23502', '22P02', '22001', '22003', '22007'].includes(errCode)) {
      status = 400;
      code = 'BAD_REQUEST';
      detail = 'Los datos proporcionados no cumplen con el formato o campos requeridos.';
    } else if (
      errCode &&
      [
        '40001',
        '40P01',
        '57014',
        'ECONNREFUSED',
        'ECONNRESET',
        'ETIMEDOUT',
        'ENOTFOUND',
        '08006',
        '08001',
        '08004',
        '08000',
        '08003',
        '57P01',
        '57P02',
        '57P03',
        '53300',
      ].includes(errCode)
    ) {
      status = 503;
      code = 'SERVICE_UNAVAILABLE';
      detail =
        'El servicio no está disponible temporalmente. Por favor, inténtalo nuevamente más tarde.';
      console.error(
        `[INTERNAL_ERROR ${traceId}] [SERVICE_UNAVAILABLE ${errCode}] ${request.method} ${pathname}:`,
        error,
      );
    } else {
      status = 500;
      code = 'INTERNAL_ERROR';
      detail = `Ocurrió un error interno en el servidor. (Código de referencia: ${traceId})`;
      console.error(
        `[INTERNAL_ERROR ${traceId}] ${request.method} ${pathname} (Code: ${errCode ?? 'none'}):`,
        error,
      );
    }
  } else {
    console.error(
      `[INTERNAL_ERROR ${traceId}] [UNKNOWN_EXCEPTION] ${request.method} ${pathname}:`,
      error,
    );
    detail = `Ocurrió un error interno en el servidor. (Código de referencia: ${traceId})`;
  }

  const problem: ProblemDetails = {
    type: `https://troki.app/errors/${code.toLowerCase().replaceAll('_', '-')}`,
    title: code,
    status,
    detail,
    instance: pathname,
    code,
    traceId,
    timestamp: new Date().toISOString(),
    ...(invalidParams && invalidParams.length > 0 ? { invalidParams } : {}),
  };

  return new Response(JSON.stringify(problem), {
    status,
    headers: {
      'Content-Type': 'application/problem+json',
      'X-Trace-Id': traceId,
      'Cache-Control': 'no-store',
    },
  });
}
// The same Web Request/Response handler is mounted by Next App Router and exercised by tests.
export function createHandler(ctx: HttpContext): (request: Request) => Promise<Response> {
  const limit = createRateLimit();
  const routes: Record<string, typeof authRoute> = {
    auth: authRoute,
    users: authRoute,
    items: catalogRoute,
    needs: needsRoute,
    search: searchRoute,
    valuation: valuationRoute,
    wallets: walletRoute,
    wallet: walletRoute,
    escrows: escrowRoute,
    escrow: escrowRoute,
    coordination: coordinationRoute,
    meetings: coordinationRoute,
    verification: verificationRoute,
    qr: verificationRoute,
    gamification: gamificationRoute,
    impact: gamificationRoute,
    governance: governanceRoute,
  };
  return async (request) => {
    const isHead = request.method === 'HEAD';
    const parsedReqUrl = parseSafeUrl(request.url, ctx.origin);
    const allowed = allowedMethods(parsedReqUrl.pathname);
    const allow = allowed
      ? [...allowed, ...(allowed.includes('GET') ? ['HEAD'] : []), 'OPTIONS'].join(', ')
      : undefined;
    let response: Response;
    try {
      limit(request);
      invariant(allowed, 404, 'NOT_FOUND', 'Ruta no encontrada.');
      if (request.method === 'OPTIONS')
        return new Response(null, {
          status: 204,
          headers: { Allow: allow!, 'Cache-Control': 'no-store' },
        });
      invariant(
        allowed.includes(request.method) || (isHead && allowed.includes('GET')),
        405,
        'METHOD_NOT_ALLOWED',
        'Método no admitido.',
      );
      if (isHead) request = new Request(request, { method: 'GET' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers.has('origin'))
        invariant(
          request.headers.get('origin') === ctx.origin,
          403,
          'INVALID_ORIGIN',
          'Origen de solicitud no autorizado.',
        );
      const url = parsedReqUrl;
      let result: Response | undefined;
      if (url.pathname === '/health' && request.method === 'GET')
        result = json({ status: 'ok', integrationMode: ctx.container.integrationMode });
      else if (
        url.pathname === '/api/v1/internal/expire' &&
        ['GET', 'POST'].includes(request.method)
      ) {
        invariant(
          ctx.cronSecret &&
            equalsSecret(request.headers.get('authorization') ?? '', `Bearer ${ctx.cronSecret}`),
          401,
          'UNAUTHENTICATED',
          'Credencial de worker inválida.',
        );
        result = json(await ctx.container.expiry.run());
      } else {
        const match = /^\/api\/v1\/([^/]+)(?:\/(.*))?$/.exec(url.pathname);
        const route = match && Object.hasOwn(routes, match[1]!) ? routes[match[1]!] : undefined;
        if (route) result = await route(request, ctx, match?.[2] ?? '');
      }
      invariant(result, 404, 'NOT_FOUND', 'Ruta no encontrada.');
      response = result;
    } catch (error) {
      response = problemResponse(error, request, ctx.origin);
    }
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set('X-Frame-Options', 'DENY');
    if (ctx.secureCookies) response.headers.set('Strict-Transport-Security', 'max-age=31536000');
    if (ctx.container.simulation) response.headers.set('X-Troki-Integration-Mode', 'simulation');
    if (response.status === 405 && allow) response.headers.set('Allow', allow);
    return isHead
      ? new Response(null, { status: response.status, headers: response.headers })
      : response;
  };
}
