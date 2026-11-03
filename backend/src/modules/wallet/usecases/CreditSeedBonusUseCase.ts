import crypto from "node:crypto";
import { IWalletRepository } from "../repositories/IWalletRepository.js";
import { ILedgerRepository } from "../repositories/ILedgerRepository.js";
import { Wallet } from "../domain/Wallet.js";
import { LedgerEntry } from "../domain/LedgerEntry.js";
import { IUnitOfWork } from "../../../shared/db/unit-of-work.js";

export class CreditSeedBonusUseCase {
  constructor(
    private walletRepo: IWalletRepository,
    private ledgerRepo: ILedgerRepository,
    private uow: IUnitOfWork
  ) {}

  public async execute(userId: string): Promise<{ walletId: string; balance: number; message: string }> {
    const runTx = this.uow.runInTransaction
      ? <T>(fn: () => Promise<T>) => this.uow.runInTransaction!(fn)
      : <T>(fn: () => Promise<T>) => this.uow.run({ system: true }, async () => await fn());

    return await runTx(async () => {
      let wallet = await this.walletRepo.findByUserId(userId);
      const now = new Date().toISOString();

      if (!wallet) {
        wallet = new Wallet({
          id: crypto.randomUUID(),
          userId,
          balanceAvailable: 0,
          balanceLocked: 0,
          seedClaimed: false,
          createdAt: now,
          updatedAt: now,
        });
        await this.walletRepo.create(wallet);
      }

      wallet.markSeedClaimed(); // Credits 50 TL, throws if already claimed

      const latestEntry = await this.ledgerRepo.getLatestEntry(wallet.id);
      const previousHash = latestEntry ? latestEntry.currentHash : "GENESIS";

      const ledgerEntry = new LedgerEntry({
        id: crypto.randomUUID(),
        walletId: wallet.id,
        transactionType: "SEED_BONUS",
        amount: 50,
        balanceAfter: wallet.getAvailable().getAmount(),
        previousHash,
        timestamp: now,
      });

      await this.walletRepo.save(wallet);
      await this.ledgerRepo.append(ledgerEntry);

      return {
        walletId: wallet.id,
        balance: wallet.getAvailable().getAmount(),
        message: "Bono de bienvenida de 50 Trokilines acreditado con éxito.",
      };
    });
  }
}
