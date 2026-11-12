import { z } from 'zod';
import {
  currentUser,
  json,
  mutationUser,
  readJson,
  type HttpContext,
} from '../../http/context.js';
import { invariant } from '../../shared/contracts/error-contracts.js';

function isStaffRole(role?: string): boolean {
  return role === 'ROLE_ADMIN' || role === 'ROLE_MODERATOR' || role === 'ADMIN';
}

export async function escrowRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if ((path === 'request-item' || path === 'request') && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.escrowController.requestItem({
        ...body,
        buyerId: user.id,
      }),
      201,
    );
  }

  if (path === 'accept-offer' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.escrowController.acceptNeedOffer({
        ...body,
        buyerId: user.id,
      }),
      201,
    );
  }

  if (path === 'my' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    return json(await ctx.container.escrowController.listByUser(user.id));
  }

  const cancelMatch = /^([^/]+)\/cancel$/.exec(path);
  if (cancelMatch && req.method === 'POST') {
    const escrowId = z.uuid().parse(cancelMatch[1]);
    const user = await mutationUser(ctx, req);
    let body: { reason?: string; referenceTime?: string } = {};
    if (req.headers.get('content-length') !== '0' && req.headers.get('content-type')) {
      body = (await readJson(req)) as { reason?: string; referenceTime?: string };
    }
    const referenceTime =
      body?.referenceTime && process.env.NODE_ENV !== 'production'
        ? new Date(body.referenceTime)
        : ctx.container.clock?.now();
    return json(
      await ctx.container.escrowController.cancel({
        escrowId,
        userId: user.id,
        reason: body?.reason,
        referenceTime,
      }),
    );
  }

  const getMatch = /^([^/]+)$/.exec(path);
  if (getMatch && req.method === 'GET') {
    const id = z.uuid().parse(getMatch[1]);
    const user = await currentUser(ctx, req);
    const escrow = await ctx.container.escrowController.getById(id);
    invariant(
      escrow.buyerId === user.id || escrow.sellerId === user.id || isStaffRole(user.role),
      403,
      'FORBIDDEN',
      'No tienes permiso para consultar los detalles de este contrato de custodia.',
    );
    return json(escrow);
  }
}
