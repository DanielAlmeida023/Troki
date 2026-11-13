import { z } from 'zod';
import {
  currentUser,
  json,
  mutationUser,
  readJson,
  type HttpContext,
} from '../../http/context.js';
import { AppError, EntityNotFoundException, invariant } from '../../shared/contracts/error-contracts.js';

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

    // Support general incident reports / claims (without escrowId)
    if (!body?.escrowId) {
      const generalReportSchema = z.object({
        reason: z.enum([
          'INAPPROPRIATE_BEHAVIOR',
          'SAFE_POINT_BREACH',
          'DEFECTIVE_ITEM',
          'GHOSTING',
          'OTHER',
          'SUSPICIOUS_ACTIVITY',
          'COUNTERFEIT',
        ]),
        details: z.string().trim().min(5).max(4000),
      });
      const parsed = generalReportSchema.parse(body);
      const result = await ctx.container.claimRepo.create({
        userId: user.id,
        claimantName: user.full_name || 'Estudiante PUCP',
        studentCode: user.email?.split('@')[0] || '20231234',
        email: user.email || 'estudiante@pucp.edu.pe',
        claimType: 'RECLAMO',
        details: parsed.details,
      });
      return json(
        {
          id: result.id,
          reportId: result.id,
          claimCode: result.claimCode,
          status: result.status,
          message: 'Reporte registrado exitosamente.',
        },
        201,
      );
    }

    const reportRes = await ctx.container.governanceController.submitReport({
      ...body,
      reporterUserId: user.id,
    });
    return json(
      {
        ...reportRes,
        id: reportRes.reportId,
      },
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

  if (path === 'claims' && req.method === 'POST') {
    const user = await currentUser(ctx, req, false);
    const claimSchema = z.object({
      claimantName: z.string().trim().min(2).max(200),
      studentCode: z.string().trim().min(8).max(20),
      email: z.string().email(),
      claimType: z.enum(['RECLAMO', 'QUEJA']),
      details: z.string().trim().min(5).max(5000),
      request: z.string().trim().max(2000).optional(),
    });
    const body = claimSchema.parse(await readJson(req));
    const result = await ctx.container.claimRepo.create({
      userId: user?.id,
      ...body,
    });
    return json(
      {
        claimCode: result.claimCode,
        registeredAt: result.createdAt.toISOString(),
        id: result.id,
        status: result.status,
        message: 'Hoja de reclamación registrada exitosamente.',
      },
      201,
    );
  }

  if (path === 'claims' && req.method === 'GET') {
    const user = await currentUser(ctx, req, false);
    if (user && isStaffRole(user.role)) {
      const claims = await ctx.container.claimRepo.listPending();
      return json({ data: claims, claims });
    }
    if (user) {
      const claims = await ctx.container.claimRepo.listByUser(user.id);
      return json({ data: claims, claims });
    }
    throw new AppError(401, 'UNAUTHORIZED', 'Inicia sesión para consultar reclamos.');
  }

  const claimByCodeMatch = /^claims\/([^/]+)$/.exec(path);
  if (claimByCodeMatch && req.method === 'GET') {
    const code = claimByCodeMatch[1]!;
    const claim = await ctx.container.claimRepo.findByCode(code);
    if (!claim) {
      throw new EntityNotFoundException('Hoja de reclamación', code);
    }
    return json({ claim });
  }
}
