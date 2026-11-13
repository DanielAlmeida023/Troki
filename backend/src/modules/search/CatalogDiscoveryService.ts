import { invariant } from '../../shared/contracts/error-contracts.js';
import type { IWalletServiceContract } from '../../shared/contracts/exchange-contracts.js';
import type { SearchInput } from '../../shared/contracts/marketplace-contracts.js';
import { searchSchema } from '../../shared/contracts/marketplace-contracts.js';
import { WalletBalanceSchema } from '../../shared/contracts/integration-contracts.js';
import type { IUnitOfWork, SqlClient } from '../../shared/db/unit-of-work.js';
import type { ISearchRepository } from './domain/services/CatalogSearchEngine.js';
export class CatalogDiscoveryService {
  constructor(
    private readonly db: IUnitOfWork,
    private readonly repos: (tx: SqlClient) => ISearchRepository,
    private readonly wallet: IWalletServiceContract,
  ) {}
  async items(input: SearchInput, user?: string) {
    input = validateSearch(input);
    let balance: number | undefined;
    if (input.affordable) {
      invariant(user, 401, 'UNAUTHENTICATED', 'Inicia sesión para filtrar por saldo.');
      const result = WalletBalanceSchema.safeParse(await this.wallet.getAvailableBalance(user));
      invariant(
        result.success,
        503,
        'INVALID_WALLET_RESPONSE',
        'La billetera devolvió un saldo inválido.',
      );
      balance = result.data.availableTL;
    }
    return this.db.run({ userId: user }, async (tx) => {
      const page = await this.repos(tx).items(input, balance);
      if (user) {
        page.data = page.data.filter(
          (item: { owner_id?: string; ownerId?: string }) =>
            (item.owner_id || item.ownerId) !== user,
        );
        page.total = page.data.length;
      }
      return page;
    });
  }
  needs(input: SearchInput, user?: string) {
    input = validateSearch(input);
    invariant(
      input.condition === undefined &&
        input.minTL === undefined &&
        input.maxTL === undefined &&
        !input.affordable,
      400,
      'UNSUPPORTED_NEED_FILTER',
      'Las necesidades no tienen estado físico ni precio de oferta.',
    );
    return this.db.run({ userId: user }, (tx) => this.repos(tx).needs(input));
  }
  categories() {
    return this.db.run({}, (tx) => this.repos(tx).categories());
  }
}
function validateSearch(input: SearchInput): SearchInput {
  return searchSchema.parse({
    ...input,
    page: input.page === undefined ? undefined : String(input.page),
    pageSize: input.pageSize === undefined ? undefined : String(input.pageSize),
    minTL: input.minTL === undefined ? undefined : String(input.minTL),
    maxTL: input.maxTL === undefined ? undefined : String(input.maxTL),
    affordable: input.affordable === undefined ? undefined : String(input.affordable),
  });
}
