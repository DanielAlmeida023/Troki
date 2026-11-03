import { GetWalletBalanceUseCase } from "../usecases/GetWalletBalanceUseCase.js";
import { CreditSeedBonusUseCase } from "../usecases/CreditSeedBonusUseCase.js";

export class WalletController {
  constructor(
    private getWalletBalanceUseCase: GetWalletBalanceUseCase,
    private creditSeedBonusUseCase: CreditSeedBonusUseCase
  ) {}

  public async getMyWallet(userId: string) {
    return await this.getWalletBalanceUseCase.execute(userId);
  }

  public async claimSeed(userId: string) {
    return await this.creditSeedBonusUseCase.execute(userId);
  }
}
