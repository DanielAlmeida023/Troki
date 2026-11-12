import {
  currentUser,
  json,
  mutationUser,
  readJson,
  type HttpContext,
} from '../../http/context.js';

export async function gamificationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if ((path === 'me' || path === 'impact/me') && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    return json(await ctx.container.gamificationController.getMyImpact(user.id));
  }

  if (path === 'kiosk' && req.method === 'GET') {
    return json(await ctx.container.gamificationController.getKioskMetrics());
  }

  if (path === 'certificate' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    const url = new URL(req.url);
    const studentName =
      url.searchParams.get('studentName') ||
      user.full_name ||
      (user as { fullName?: string }).fullName ||
      user.email;
    return json(await ctx.container.gamificationController.generateCertificate(user.id, studentName));
  }

  if (path === 'certificate' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as { studentName?: string };
    const studentName =
      body?.studentName ||
      user.full_name ||
      (user as { fullName?: string }).fullName ||
      user.email;
    return json(await ctx.container.gamificationController.generateCertificate(user.id, studentName));
  }
}
