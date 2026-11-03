import { currentUser, json, queryInput, type HttpContext } from '../../http/context.js';
import { searchSchema } from '../../shared/contracts/marketplace-contracts.js';
export async function searchRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (req.method !== 'GET') return;
  if (path === 'categories') return json({ data: await ctx.container.search.categories() });
  if (path === 'items' || path === 'needs') {
    const user = await currentUser(ctx, req, false);
    const input = searchSchema.parse(queryInput(req));
    return json(
      path === 'items'
        ? await ctx.container.search.items(input, user?.id)
        : await ctx.container.search.needs(input, user?.id),
    );
  }
}
