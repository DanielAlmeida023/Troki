import { json, mutationUser, readJson, type HttpContext } from '../../http/context.js';

export async function verificationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'totem-checkin' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.verificationController.totemCheckin({
      ...body,
      userId: user.id,
    });
    return json(result);
  }

  if (path === 'generate-qr' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.verificationController.generateQR({
      ...body,
      userId: user.id,
    });
    return json(result);
  }

  if (path === 'redeem-qr' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.verificationController.redeemQR({
      ...body,
      scannerUserId: user.id,
    });
    return json(result);
  }

  if (path === 'reject-physical' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.verificationController.rejectPhysical({
      ...body,
      buyerId: user.id,
    });
    return json(result);
  }
}
