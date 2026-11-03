import { z } from 'zod';
import {
  currentUser,
  json,
  mutationUser,
  queryInput,
  readJson,
  type HttpContext,
} from '../../http/context.js';
import {
  acceptOfferSchema,
  publishNeedSchema,
  searchSchema,
  submitOfferSchema,
} from '../../shared/contracts/marketplace-contracts.js';
export async function needsRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (path === '' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    return json(
      await ctx.container.needs.publish(user.id, publishNeedSchema.parse(await readJson(req))),
      201,
    );
  }
  if (path === '' && req.method === 'GET') {
    const user = await currentUser(ctx, req, false);
    return json(await ctx.container.search.needs(searchSchema.parse(queryInput(req)), user?.id));
  }
  if (path === 'accept-offer' && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    return json(
      await ctx.container.needs.acceptOffer(
        user.id,
        user.is_freshman,
        acceptOfferSchema.parse(await readJson(req)),
      ),
    );
  }
  const match = /^([^/]+)(\/offers)?$/.exec(path);
  if (!match || !['GET', 'POST'].includes(req.method)) return;
  const id = z.uuid().parse(match[1]);
  if (!match[2] && req.method === 'GET') {
    const user = await currentUser(ctx, req, false);
    return json(await ctx.container.needs.get(id, user?.id));
  }
  if (match[2] && req.method === 'POST') {
    const user = await mutationUser(ctx, req);
    return json(
      await ctx.container.needs.submitOffer(
        user.id,
        id,
        submitOfferSchema.parse(await readJson(req)),
      ),
      201,
    );
  }
  if (match[2] && req.method === 'GET') {
    const user = (await currentUser(ctx, req))!;
    return json({ data: await ctx.container.needs.listOffers(user.id, id) });
  }
}
