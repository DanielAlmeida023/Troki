import {
  json,
  mutationUser,
  readJson,
  type HttpContext,
} from '../../http/context.js';

export async function verificationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if ((path === 'checkin' || path === 'totem-checkin') && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.verificationController.totemCheckin({
        ...body,
        userId: user.id,
      }),
    );
  }

  if ((path === 'generate-qr' || path === 'generate') && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.verificationController.generateQR({
        ...body,
        userId: user.id,
      }),
    );
  }

  if ((path === 'redeem-qr' || path === 'redeem') && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.verificationController.redeemQR({
        ...body,
        scannerUserId: user.id,
      }),
    );
  }

  if (path === 'reject-delivery' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.verificationController.rejectDelivery({
        ...body,
        buyerId: user.id,
      }),
    );
  }
}
