import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { createContainer, AppContainer } from "../../src/core/container.js";
import { Trokilines } from "../../src/modules/wallet/domain/Trokilines.js";
import { LedgerEntry } from "../../src/modules/wallet/domain/LedgerEntry.js";

describe("M6: WAL - Trokilines Ledger & Wallet Service", () => {
  let container: AppContainer;
  const testUserId = crypto.randomUUID();

  beforeEach(() => {
    container = createContainer();
  });

  it("should claim initial seed bonus of 50 TL for new student", async () => {
    const result = await container.creditSeedBonusUseCase.execute(testUserId);
    expect(result.balance).toBe(50);
    expect(result.message).toContain("50 Trokilines");

    const wallet = await container.getWalletBalanceUseCase.execute(testUserId);
    expect(wallet.balanceAvailable).toBe(50);
    expect(wallet.balanceLocked).toBe(0);
    expect(wallet.totalBalance).toBe(50);
    expect(wallet.recentTransactions.length).toBe(1);
    expect(wallet.recentTransactions[0].type).toBe("SEED_BONUS");
  });

  it("should reject double claiming seed bonus (idempotency)", async () => {
    await container.creditSeedBonusUseCase.execute(testUserId);

    await expect(
      container.creditSeedBonusUseCase.execute(testUserId)
    ).rejects.toThrow("El usuario ya ha recibido su bono inicial");
  });

  it("should enforce Trokilines integer value object and reject floats", () => {
    expect(() => Trokilines.of(10.5)).toThrow("Los Trokilines deben ser números enteros exactos");
    const valid = Trokilines.of(50);
    expect(valid.getAmount()).toBe(50);
    expect(valid.add(10).getAmount()).toBe(60);
    expect(valid.subtract(20).getAmount()).toBe(30);
  });

  it("should lock funds for escrow custody and fail if balance is insufficient", async () => {
    await container.creditSeedBonusUseCase.execute(testUserId); // has 50 TL
    const escrowId = crypto.randomUUID();

    // Lock 20 TL
    await container.walletService.lockEscrowFunds(testUserId, escrowId, 20);
    let balance = await container.walletService.getAvailableBalance(testUserId);
    expect(balance.availableTL).toBe(30);
    expect(balance.lockedTL).toBe(20);
    expect(balance.totalTL).toBe(50);

    // Attempting to lock 40 TL more (only 30 available) must throw
    await expect(
      container.walletService.lockEscrowFunds(testUserId, escrowId, 40)
    ).rejects.toThrow("saldo disponible actual es de 30 TL");
  });

  it("should verify cryptographic append-only hash chain integrity", async () => {
    await container.creditSeedBonusUseCase.execute(testUserId);
    const wallet = await container.walletRepo.findByUserId(testUserId);
    expect(wallet).not.toBeNull();

    const integrityBefore = await container.ledgerRepo.verifyChainIntegrity(wallet!.id);
    expect(integrityBefore.isValid).toBe(true);

    // Append lock and unlock transactions
    const escrowId = crypto.randomUUID();
    await container.walletService.lockEscrowFunds(testUserId, escrowId, 15);
    await container.walletService.unlockEscrowFunds(testUserId, escrowId, 15);

    const integrityAfter = await container.ledgerRepo.verifyChainIntegrity(wallet!.id);
    expect(integrityAfter.isValid).toBe(true);

    // Tampering test: artificially modify an entry
    const history = await container.ledgerRepo.findByWalletId(wallet!.id);
    expect(history.length).toBe(3);

    const tamperedEntry = new LedgerEntry({
      id: history[0].id,
      walletId: history[0].walletId,
      transactionType: history[0].transactionType,
      amount: 99999, // tampered amount
      balanceAfter: history[0].balanceAfter,
      previousHash: history[0].previousHash,
      timestamp: history[0].timestamp,
      currentHash: history[0].currentHash, // hash no longer matches data
    });

    expect(tamperedEntry.verifyIntegrity()).toBe(false);
  });

  it("should credit safe point bonus (+5 TL) to both parties upon settlement", async () => {
    const buyerId = crypto.randomUUID();
    const sellerId = crypto.randomUUID();
    const escrowId = crypto.randomUUID();

    await container.creditSeedBonusUseCase.execute(buyerId); // 50 TL
    await container.creditSeedBonusUseCase.execute(sellerId); // 50 TL

    // Lock 20 TL from buyer for escrow
    await container.walletService.lockEscrowFunds(buyerId, escrowId, 20);

    // Settle with safe point bonus
    await container.walletService.settleEscrow(buyerId, sellerId, escrowId, 20, true);

    const buyerBal = await container.walletService.getAvailableBalance(buyerId);
    const sellerBal = await container.walletService.getAvailableBalance(sellerId);

    // Buyer: started with 50, locked 20 (available 30). Settled: locked deducted. Received +5 safe point = 35 TL available!
    expect(buyerBal.availableTL).toBe(35);
    expect(buyerBal.lockedTL).toBe(0);

    // Seller: started with 50. Received 20 TL from item + 5 TL safe point = 75 TL available!
    expect(sellerBal.availableTL).toBe(75);
    expect(sellerBal.lockedTL).toBe(0);
  });
});
