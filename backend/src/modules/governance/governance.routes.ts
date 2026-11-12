import { z } from 'zod';
import {
  currentUser,
  json,
  mutationUser,
  readJson,
  type HttpContext,
} from '../../http/context.js';
import { EntityNotFoundException, invariant } from '../../shared/contracts/error-contracts.js';

function isStaffRole(role?: string): boolean {
  return role === 'ROLE_ADMIN' || role === 'ROLE_MODERATOR' || role === 'ADMIN';
}

export async function governanceRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if ((path === 'report' || path === 'reports') && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.governanceController.submitReport({
        ...body,
        reporterUserId: user.id,
      }),
      201,
    );
  }

  if (path === 'ghosting-check' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = (await readJson(req)) as { escrowId: string; referenceTime?: string };
    const escrowId = z.uuid().parse(body?.escrowId);
    const escrow = await ctx.container.escrowRepo?.findById(escrowId);
    if (!escrow) {
      throw new EntityNotFoundException('Contrato de custodia', escrowId);
    }
    invariant(
      escrow.buyerId === user.id || escrow.sellerId === user.id || isStaffRole(user.role),
      403,
      'FORBIDDEN',
      'Solo los participantes del intercambio o moderadores pueden solicitar verificación de inasistencia.',
    );
    const allowCustomTime = process.env.NODE_ENV !== 'production' || isStaffRole(user.role);
    const refTime =
      allowCustomTime && body?.referenceTime
        ? new Date(body.referenceTime)
        : ctx.container.clock.now();
    return json(await ctx.container.governanceController.checkGhosting(escrowId, refTime));
  }

  if (path === 'reports/pending' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    invariant(
      isStaffRole(user.role),
      403,
      'FORBIDDEN',
      'Solo moderadores o administradores pueden listar reportes pendientes.',
    );
    const reports = await ctx.container.governanceController.listPendingReports();
    return json({ data: reports, reports });
  }

  if (path === 'resolve-dispute' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    invariant(
      isStaffRole(user.role),
      403,
      'FORBIDDEN',
      'Solo moderadores o administradores pueden resolver disputas.',
    );
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.governanceController.resolveDispute({
        ...body,
        adminUserId: user.id,
      }),
    );
  }

  const resolveByIdMatch = /^reports\/([^/]+)\/resolve$/.exec(path);
  if (resolveByIdMatch && req.method === 'POST') {
    const reportId = z.uuid().parse(resolveByIdMatch[1]);
    const user = await mutationUser(ctx, req);
    invariant(
      isStaffRole(user.role),
      403,
      'FORBIDDEN',
      'Solo moderadores o administradores pueden resolver disputas.',
    );
    const body = (await readJson(req)) as Record<string, unknown>;
    return json(
      await ctx.container.governanceController.resolveDispute({
        ...body,
        reportId,
        adminUserId: user.id,
      }),
    );
  }
}
