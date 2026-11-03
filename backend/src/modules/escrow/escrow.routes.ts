import { currentUser, json, mutationUser, readJson, type HttpContext } from '../../http/context.js';

export async function escrowRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'request' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = await readJson(req) as Record<string, unknown>;
    // Inject authenticated buyerId
    const result = await ctx.container.escrowController.requestItem({
      ...body,
      buyerId: user.id,
    });
    return json(result, 201);
  }

  if (path === 'accept-offer' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = await readJson(req) as Record<string, unknown>;
    // Inject authenticated buyerId
    const result = await ctx.container.escrowController.acceptNeedOffer({
      ...body,
      buyerId: user.id,
    });
    return json(result, 201);
  }

  const cancelMatch = /^([^/]+)\/cancel$/.exec(path);
  if (cancelMatch && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req).catch(() => ({}))) as Record<string, unknown>;
    const escrowId = cancelMatch[1]!;
    const result = await ctx.container.escrowController.cancel(
      escrowId,
      user.id,
      typeof body.reason === 'string' ? body.reason : undefined,
    );
    return json(result);
  }

  if (path && !path.includes('/') && req.method === 'GET') {
    await currentUser(ctx, req);
    const result = await ctx.container.escrowController.getEscrowDetails(path);
    return json(result);
  }
}
