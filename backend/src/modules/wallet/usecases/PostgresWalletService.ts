import type { IUnitOfWork } from '../../../shared/db/unit-of-work.js';
import type { IWalletServiceContract } from '../../../shared/contracts/exchange-contracts.js';
import { PostgresWalletRepository } from '../repositories/PostgresWalletRepository.js';

export class PostgresWalletService implements IWalletServiceContract {
  constructor(private readonly db: IUnitOfWork) {}

  public async getAvailableBalance(
    userId: string,
  ): Promise<{ availableTL: number; lockedTL: number; totalTL?: number }> {
    return this.db.run({ userId }, async (tx) => {
      const repo = new PostgresWalletRepository(tx);
      const wallet = await repo.findByUserId(userId);
      if (!wallet) {
        return {
          availableTL: 0,
          lockedTL: 0,
          totalTL: 0,
        };
      }
      return {
        availableTL: wallet.getAvailable().getAmount(),
        lockedTL: wallet.getLocked().getAmount(),
        totalTL: wallet.getTotal().getAmount(),
      };
    });
  }
}
