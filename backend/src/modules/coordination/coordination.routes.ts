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

export async function coordinationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'safe-points' && req.method === 'GET') {
    const safePoints = await ctx.container.meetingController.listSafePoints();
    return json({ data: safePoints, safePoints });
  }

  if (path === 'propose' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.meetingController.propose({
        ...body,
        userId: user.id,
      }),
      201,
    );
  }

  if (path === 'accept' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.meetingController.accept({
        ...body,
        userId: user.id,
      }),
    );
  }

  const acceptByIdMatch = /^([^/]+)\/accept$/.exec(path);
  if (acceptByIdMatch && req.method === 'POST') {
    const meetingId = z.uuid().parse(acceptByIdMatch[1]);
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.meetingController.accept({
        ...body,
        meetingId,
        userId: user.id,
      }),
    );
  }

  if (path === 'status' && req.method === 'PATCH') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.meetingController.updateStatus({
        ...body,
        userId: user.id,
      }),
    );
  }

  const statusByIdMatch = /^([^/]+)\/status$/.exec(path);
  if (statusByIdMatch && (req.method === 'PATCH' || req.method === 'POST')) {
    const meetingId = z.uuid().parse(statusByIdMatch[1]);
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.meetingController.updateStatus({
        ...body,
        meetingId,
        userId: user.id,
      }),
    );
  }

  const getMatch = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(path);
  if (getMatch && req.method === 'GET') {
    const id = getMatch[1]!;
    const user = await currentUser(ctx, req);
    const details = await ctx.container.meetingController.getDetails(id);
    const escrow = await ctx.container.escrowRepo?.findById(details.meeting.escrowId);
    const isParticipant =
      details.meeting.proposerId === user.id ||
      escrow?.buyerId === user.id ||
      escrow?.sellerId === user.id ||
      isStaffRole(user.role);
    invariant(
      isParticipant,
      403,
      'FORBIDDEN',
      'No tienes permiso para visualizar los detalles de este encuentro.',
    );
    return json({
      ...details,
      buyerCheckinAt: escrow?.checkedInBuyerAt ?? null,
      sellerCheckinAt: escrow?.checkedInSellerAt ?? null,
    });
  }
}
