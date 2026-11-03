import { currentUser, json, mutationUser, readJson, type HttpContext } from '../../http/context.js';
import { invariant } from '../../shared/contracts/error-contracts.js';

export async function governanceRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'reports' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.governanceController.submitReport({
      ...body,
      reporterUserId: user.id,
    });
    return json(result, 201);
  }

  if (path === 'ghosting-check' && req.method === 'POST') {
    await mutationUser(ctx, req);
    const body = (await readJson(req)) as { escrowId: string; referenceTime?: string };
    const result = await ctx.container.governanceController.checkGhosting(
      body.escrowId,
      body.referenceTime ? new Date(body.referenceTime) : undefined,
    );
    return json(result);
  }

  if (path === 'reports/pending' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    invariant(user.role === 'ADMIN', 403, 'FORBIDDEN', 'Se requieren permisos de moderador/administrador.');
    const list = await ctx.container.governanceController.listPending();
    return json({ data: list });
  }

  const resolveMatch = /^reports\/([^/]+)\/resolve$/.exec(path);
  if (resolveMatch && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    invariant(user.role === 'ADMIN', 403, 'FORBIDDEN', 'Se requieren permisos de moderador/administrador.');
    const body = (await readJson(req)) as Record<string, unknown>;
    const result = await ctx.container.governanceController.resolve({
      ...body,
      reportId: resolveMatch[1]!,
      adminUserId: user.id,
    });
    return json(result);
  }
}
