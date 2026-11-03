import type { SearchInput } from '../../../shared/contracts/marketplace-contracts.js';
import type { SqlClient } from '../../../shared/db/unit-of-work.js';
import type { ISearchRepository } from '../domain/services/CatalogSearchEngine.js';
export class PostgresSearchRepository implements ISearchRepository {
  constructor(
    private readonly tx: SqlClient,
    private readonly now: Date,
  ) {}
  private async search(kind: 'items' | 'needs', input: SearchInput, maxAffordable?: number) {
    const result = await this.tx.query<{ result: { data: object[]; total: number } }>(
      'SELECT troki_search.catalog_page($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) AS result',
      [
        kind,
        this.now,
        input.q,
        input.category ?? null,
        input.condition ?? null,
        input.size ?? null,
        input.preferredSafePoint ?? null,
        input.minTL ?? null,
        input.maxTL ?? null,
        maxAffordable === undefined ? null : Math.min(150, maxAffordable),
        input.pageSize,
        (input.page - 1) * input.pageSize,
      ],
    );
    const page = result.rows[0]!.result;
    return {
      data: page.data,
      page: input.page,
      pageSize: input.pageSize,
      total: page.total,
    };
  }
  items(input: SearchInput, maxAffordable?: number) {
    return this.search('items', input, maxAffordable);
  }
  needs(input: SearchInput) {
    return this.search('needs', input);
  }
  async categories() {
    return (await this.tx.query('SELECT code,label,base_price_tl FROM categories ORDER BY code'))
      .rows;
  }
}
