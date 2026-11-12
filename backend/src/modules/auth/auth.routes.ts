import { z } from 'zod';
import {
  cookieValue,
  currentUser,
  equalsSecret,
  json,
  mutationUser,
  readJson,
  sessionToken,
  setCookie,
  type HttpContext,
} from '../../http/context.js';
import { invariant } from '../../shared/contracts/error-contracts.js';
import { hashSecret } from './IdentityAuthService.js';
const callbackSchema = z
  .object({ idToken: z.string().min(1).max(16000), csrfToken: z.string().min(1).max(128) })
  .strict();
export async function authRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'challenge' && req.method === 'POST') {
    const challenge = await ctx.container.auth.challenge();
    const response = json({
      nonce: challenge.nonce,
      csrfToken: challenge.secret,
      expiresAt: challenge.expiresAt,
    });
    setCookie(response, 'troki_auth_challenge', challenge.secret, ctx, {
      sameSite: 'Strict',
      maxAge: 600,
    });
    return response;
  }
  if (path === 'callback' && req.method === 'POST') {
    const body = callbackSchema.parse(await readJson(req));
    const secret = cookieValue(req, 'troki_auth_challenge');
    invariant(
      secret && equalsSecret(secret, body.csrfToken),
      403,
      'INVALID_CSRF',
      'El desafío CSRF no es válido.',
    );
    const result = await ctx.container.auth.callback(body.idToken, secret);
    const response = json({
      user: result.user,
      csrfToken: hashSecret(`csrf:${result.token}`),
      expiresAt: result.expiresAt,
    });
    setCookie(response, 'troki_auth_challenge', '', ctx, { maxAge: 0 });
    setCookie(response, 'troki_session', result.token, ctx, { expires: result.expiresAt });
    return response;
  }
  if (path === 'me' && req.method === 'GET')
    return json({
      user: await currentUser(ctx, req),
      csrfToken: hashSecret(`csrf:${sessionToken(req)!}`),
    });
  if (path === 'logout' && req.method === 'POST') {
    await mutationUser(ctx, req);
    await ctx.container.auth.logout(sessionToken(req)!);
    const response = new Response(null, { status: 204 });
    setCookie(response, 'troki_session', '', ctx, { maxAge: 0 });
    return response;
  }
  if (path === 'institutional' && req.method === 'POST') {
    const body = z
      .object({
        email: z.string().email(),
        fullName: z.string().min(2).max(160),
        isFreshman: z.boolean().optional(),
      })
      .parse(await readJson(req));
    const result = await ctx.container.auth.loginInstitutional(body);
    const response = json({
      user: result.user,
      csrfToken: hashSecret(`csrf:${result.token}`),
      expiresAt: result.expiresAt,
    });
    setCookie(response, 'troki_session', result.token, ctx, { expires: result.expiresAt });
    return response;
  }
  if (path === 'names' && req.method === 'GET') {
    const url = new URL(req.url, ctx.origin);
    const ids = (url.searchParams.get('ids') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const users = await ctx.container.auth.resolveUserNames(ids);
    return json({ users });
  }
}
