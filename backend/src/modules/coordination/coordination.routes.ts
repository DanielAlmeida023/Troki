import { currentUser, json, mutationUser, readJson, type HttpContext } from '../../http/context.js';

export async function coordinationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'safe-points' && req.method === 'GET') {
    const safePoints = await ctx.container.meetingController.getSafePoints();
    return json({ data: safePoints });
  }

  if (path === 'propose' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.meetingController.propose({
      ...body,
      userId: user.id,
    });
    return json(result, 201);
  }

  if (path === 'accept' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.meetingController.accept({
      ...body,
      userId: user.id,
    });
    return json(result);
  }

  if (path === 'status' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.meetingController.updateStatus({
      ...body,
      userId: user.id,
    });
    return json(result);
  }

  if (path && !path.includes('/') && req.method === 'GET') {
    await currentUser(ctx, req);
    const result = await ctx.container.meetingController.getDetails(path);
    return json(result);
  }
}
