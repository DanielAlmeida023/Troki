import { z } from 'zod';
import {
  currentUser,
  json,
  mutationUser,
  readJson,
  type HttpContext,
} from '../../http/context.js';
import { invariant } from '../../shared/contracts/error-contracts.js';

const rateSchema = z.object({
  escrowId: z.string().uuid(),
  score: z.number().int().min(1).max(5),
  tags: z.array(z.enum(['PUNTUAL', 'AMABLE', 'OBJETO_CONFORME'])).optional(),
});

export async function gamificationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === 'activity' && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    invariant(user, 401, 'UNAUTHENTICATED', 'Inicia sesión para continuar.');
    const [personal, campus] = await Promise.all([
      ctx.container.escrowRepo.getCompletedActivity(user.id),
      ctx.container.escrowRepo.getCompletedActivity(),
    ]);
    return json({ personal, campus });
  }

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

  if (path === 'rate' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const body = rateSchema.parse(await readJson(req));
    const escrow = await ctx.container.escrowRepo?.findById(body.escrowId);
    invariant(escrow, 404, 'ERR_NOT_FOUND', 'Contrato de custodia no encontrado.');
    invariant(
      escrow.buyerId === user.id || escrow.sellerId === user.id,
      403,
      'FORBIDDEN',
      'Solo las partes del intercambio pueden calificar este contrato.',
    );
    return json({
      success: true,
      escrowId: body.escrowId,
      score: body.score,
      tags: body.tags ?? [],
    });
  }
}
