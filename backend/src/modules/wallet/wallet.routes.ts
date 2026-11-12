import { currentUser, json, mutationUser, type HttpContext } from '../../http/context.js';

export async function walletRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if ((path === 'me' || path === 'balance') && req.method === 'GET') {
    const user = await currentUser(ctx, req);
    const balance = await ctx.container.walletController.getMyWallet(user.id);
    return json(balance);
  }

  if ((path === 'seed' || path === 'seed-bonus') && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    const result = await ctx.container.walletController.claimSeed(user.id);
    return json(result, 201);
  }
}
