import { ItemCondition } from '../../shared/contracts/exchange-contracts.js';
import { valuationSchema } from '../../shared/contracts/marketplace-contracts.js';
import { json, readJson, type HttpContext } from '../../http/context.js';
import type { ValuationResult } from '../../shared/contracts/valuation-contracts.js';
import type { SqlClient } from '../../shared/db/unit-of-work.js';
export async function valuationRoute(
  req: Request,
  ctx: HttpContext,
  path: string,
): Promise<Response | undefined> {
  if (req.method !== 'POST') return;
  if (path === 'calculate')
    return json(await ctx.container.valuation.execute(valuationSchema.parse(await readJson(req))));
  if (path === 'simulate') {
    const input = valuationSchema
      .omit({ condition: true, customPriceTL: true })
      .parse(await readJson(req));
    return json({
      scenarios: await ctx.container.db.run({}, async (tx: SqlClient) => {
        const scenarios: Array<ValuationResult & { condition: ItemCondition }> = [];
        for (const condition of Object.values(ItemCondition))
          scenarios.push({
            condition,
            ...(await ctx.container.valuation.execute({ ...input, condition }, tx)),
          });
        return scenarios;
      }),
    });
  }
}
