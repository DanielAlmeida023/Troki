import crypto from "node:crypto";
import { IWalletRepository } from "../repositories/IWalletRepository.js";
import { ILedgerRepository } from "../repositories/ILedgerRepository.js";
import { Wallet } from "../domain/Wallet.js";
import { LedgerEntry, LedgerTransactionType } from "../domain/LedgerEntry.js";
import { Trokilines } from "../domain/Trokilines.js";
import { IUnitOfWork } from "../../../shared/db/unit-of-work.js";
import { IWalletServiceContract } from "../../../shared/contracts/exchange-contracts.js";

export class TrokilinesLedgerService implements IWalletServiceContract {
  constructor(
    private walletRepo: IWalletRepository,
    private ledgerRepo: ILedgerRepository,
    private uow: IUnitOfWork
  ) {}

  private async getOrCreateWallet(userId: string): Promise<Wallet> {
    let wallet = await this.walletRepo.findByUserId(userId);
    if (!wallet) {
      const now = new Date().toISOString();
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
    return wallet;
  }

  private async appendLedgerEntry(
    wallet: Wallet,
    type: LedgerTransactionType,
    amount: number,
    referenceId?: string
  ): Promise<void> {
    const latest = await this.ledgerRepo.getLatestEntry(wallet.id);
    const previousHash = latest ? latest.currentHash : "GENESIS";
    const entry = new LedgerEntry({
      id: crypto.randomUUID(),
      walletId: wallet.id,
      transactionType: type,
      amount,
      balanceAfter: wallet.getAvailable().getAmount(),
      referenceId,
      previousHash,
      timestamp: new Date().toISOString(),
    });
    await this.ledgerRepo.append(entry);
  }

  public async getAvailableBalance(userId: string): Promise<{ availableTL: number; lockedTL: number; totalTL: number }> {
    const wallet = await this.getOrCreateWallet(userId);
    return {
      availableTL: wallet.getAvailable().getAmount(),
      lockedTL: wallet.getLocked().getAmount(),
      totalTL: wallet.getTotal().getAmount(),
    };
  }

  private async executeInTx<T>(fn: () => Promise<T>): Promise<T> {
    if (this.uow.runInTransaction) {
      return await this.uow.runInTransaction(fn);
    }
    return await this.uow.run({ system: true }, async () => await fn());
  }

  public async lockEscrowFunds(buyerId: string, escrowId: string, amountTL: number): Promise<void> {
    await this.executeInTx(async () => {
      const wallet = await this.getOrCreateWallet(buyerId);
      wallet.lockFunds(Trokilines.of(amountTL));

      await this.walletRepo.save(wallet);
      await this.appendLedgerEntry(wallet, "ESCROW_LOCK", -amountTL, escrowId);
    });
  }

  public async unlockEscrowFunds(buyerId: string, escrowId: string, amountTL: number): Promise<void> {
    await this.executeInTx(async () => {
      const wallet = await this.getOrCreateWallet(buyerId);
      wallet.unlockFunds(Trokilines.of(amountTL));

      await this.walletRepo.save(wallet);
      await this.appendLedgerEntry(wallet, "ESCROW_UNLOCK", amountTL, escrowId);
    });
  }

  public async settleEscrow(
    buyerId: string,
    sellerId: string,
    escrowId: string,
    amountTL: number,
    isSafePoint = false
  ): Promise<void> {
    await this.executeInTx(async () => {
      const buyerWallet = await this.getOrCreateWallet(buyerId);
      const sellerWallet = await this.getOrCreateWallet(sellerId);

      // Debit locked funds from buyer
      buyerWallet.debitLocked(Trokilines.of(amountTL));
      await this.walletRepo.save(buyerWallet);
      await this.appendLedgerEntry(buyerWallet, "ESCROW_SETTLEMENT", -amountTL, escrowId);

      // Credit available funds to seller
      if (amountTL > 0) {
        sellerWallet.creditAvailable(Trokilines.of(amountTL));
        await this.walletRepo.save(sellerWallet);
        await this.appendLedgerEntry(sellerWallet, "ESCROW_SETTLEMENT", amountTL, escrowId);
      }

      // If safe point bonus applies (RN-05 / RF-WAL-006: prohibited on 0 TL solidarity donations): +5 TL to both parties
      if (isSafePoint && amountTL > 0) {
        buyerWallet.creditAvailable(Trokilines.of(5));
        await this.walletRepo.save(buyerWallet);
        await this.appendLedgerEntry(buyerWallet, "SAFE_POINT_BONUS", 5, escrowId);

        sellerWallet.creditAvailable(Trokilines.of(5));
        await this.walletRepo.save(sellerWallet);
        await this.appendLedgerEntry(sellerWallet, "SAFE_POINT_BONUS", 5, escrowId);
      }
    });
  }

  public async applyPenalty(
    userId: string,
    amountTL: number,
    type: "GHOSTING_FINE" | "LATE_CANCEL_FINE",
    referenceId: string
  ): Promise<void> {
    await this.executeInTx(async () => {
      const wallet = await this.getOrCreateWallet(userId);
      wallet.applyPenalty(Trokilines.of(amountTL));

      await this.walletRepo.save(wallet);
      await this.appendLedgerEntry(wallet, type, -amountTL, referenceId);
    });
  }

  public async applyCompensation(userId: string, amountTL: number, referenceId: string): Promise<void> {
    await this.executeInTx(async () => {
      const wallet = await this.getOrCreateWallet(userId);
      wallet.creditAvailable(Trokilines.of(amountTL));

      await this.walletRepo.save(wallet);
      await this.appendLedgerEntry(wallet, "GHOSTING_COMPENSATION", amountTL, referenceId);
    });
  }
}
