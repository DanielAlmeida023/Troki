import { currentUser, json, type HttpContext } from '../../http/context.js';

export async function gamificationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'impact/me' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    const profile = await ctx.container.gamificationController.getMyImpact(user.id);
    return json(profile);
  }

  if (path === 'kiosk' && req.method === 'GET') {
    const metrics = await ctx.container.gamificationController.getKioskMetrics();
    return json(metrics);
  }

  if (path === 'certificate' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    const url = new URL(req.url);
    const studentName = url.searchParams.get('studentName') ?? undefined;
    const cert = await ctx.container.gamificationController.getCertificate(user.id, studentName);
    return json(cert);
  }
}
