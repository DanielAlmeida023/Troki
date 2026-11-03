import { describe, it, expect, vi } from 'vitest';
import { CatalogDiscoveryService } from '../../src/modules/search/CatalogDiscoveryService.js';
import { searchSchema } from '../../src/shared/contracts/marketplace-contracts.js';
import type { IWalletServiceContract } from '../../src/shared/contracts/exchange-contracts.js';
describe('Frontera de billetera y búsqueda interna', () => {
  it.each([
    null,
    {},
    { availableTL: -1, lockedTL: 0 },
    { availableTL: 10, lockedTL: -1 },
    { availableTL: 10.5, lockedTL: 0 },
  ])('rechaza adaptador malformado sin iniciar consultas: %j', async (result) => {
    const run = vi.fn();
    const wallet = {
      async getAvailableBalance() {
        return result;
      },
    } as unknown as IWalletServiceContract;
    const service = new CatalogDiscoveryService(
      { run },
      () => {
        throw new Error('Unexpected repository');
      },
      wallet,
    );
    await expect(
      service.items(searchSchema.parse({ affordable: 'true' }), 'buyer'),
    ).rejects.toMatchObject({ status: 503, code: 'INVALID_WALLET_RESPONSE' });
    expect(run).not.toHaveBeenCalled();
  });
  it('rechaza paginación interna negativa antes de SQL', async () => {
    const run = vi.fn();
    const service = new CatalogDiscoveryService(
      { run },
      () => {
        throw new Error('Unexpected repository');
      },
      {
        async getAvailableBalance() {
          return { availableTL: 0, lockedTL: 0 };
        },
      },
    );
    await expect(service.items({ ...searchSchema.parse({}), pageSize: -1 })).rejects.toThrow();
    expect(run).not.toHaveBeenCalled();
  });
});
