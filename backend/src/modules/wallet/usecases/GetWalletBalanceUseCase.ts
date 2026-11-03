import crypto from "node:crypto";
import { IWalletRepository } from "../repositories/IWalletRepository.js";
import { ILedgerRepository } from "../repositories/ILedgerRepository.js";
import { Wallet } from "../domain/Wallet.js";

export interface WalletBalanceResponseDTO {
  walletId: string;
  userId: string;
  balanceAvailable: number;
  balanceLocked: number;
  totalBalance: number;
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    referenceId?: string;
    timestamp: string;
    hash: string;
  }>;
}

export class GetWalletBalanceUseCase {
  constructor(
    private walletRepo: IWalletRepository,
    private ledgerRepo: ILedgerRepository
  ) {}

  public async execute(userId: string): Promise<WalletBalanceResponseDTO> {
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

    const history = await this.ledgerRepo.findByWalletId(wallet.id, 20);

    return {
      walletId: wallet.id,
      userId: wallet.userId,
      balanceAvailable: wallet.getAvailable().getAmount(),
      balanceLocked: wallet.getLocked().getAmount(),
      totalBalance: wallet.getTotal().getAmount(),
      recentTransactions: history.map((h) => ({
        id: h.id,
        type: h.transactionType,
        amount: h.amount,
        balanceAfter: h.balanceAfter,
        referenceId: h.referenceId,
        timestamp: h.timestamp,
        hash: h.currentHash,
      })),
    };
  }
}
