import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { createContainer, AppContainer } from "../../src/core/container.js";
import { CategoryEnum, EscrowStatus } from "../../src/shared/contracts/exchange-contracts.js";

describe("M7: ESC - Escrow Queue Engine & Stock Reservation", () => {
  let container: AppContainer;
  const sellerId = crypto.randomUUID();
  const buyerId1 = crypto.randomUUID();
  const buyerId2 = crypto.randomUUID();
  const itemId = crypto.randomUUID();

  beforeEach(async () => {
    container = createContainer();

    // Give seeds to buyers and seller
    await container.creditSeedBonusUseCase.execute(sellerId);
    await container.creditSeedBonusUseCase.execute(buyerId1);
    await container.creditSeedBonusUseCase.execute(buyerId2);

    // Register catalog item with stock = 2, unitPrice = 15 TL
    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Libro de Cálculo 1 Stewart",
      category: CategoryEnum.LIBROS,
      unitPriceTL: 15,
      isSolidarityDonation: false,
      quantityAvailable: 2,
    });
  });

  it("should successfully reserve item stock and lock funds in 72h escrow", async () => {
    const res = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId: buyerId1,
      requestedQuantity: 1,
    });

    expect(res.success).toBe(true);
    expect(res.status).toBe(EscrowStatus.LOCKED_72H);
    expect(res.quantityCommitted).toBe(1);
    expect(res.totalTL).toBe(15);
    expect(res.escrowId).toBeDefined();

    // Verify buyer wallet funds are locked
    const buyerBal = await container.walletService.getAvailableBalance(buyerId1);
    expect(buyerBal.availableTL).toBe(35); // 50 - 15
    expect(buyerBal.lockedTL).toBe(15);

    // Verify item remaining stock is 1
    const stockInfo = await container.itemStockReader.getItemDetails(itemId);
    expect(stockInfo?.quantityAvailable).toBe(1);
  });

  it("should prevent self-purchase by the seller", async () => {
    await expect(
      container.requestItemEscrowUseCase.execute({
        itemId,
        buyerId: sellerId,
        requestedQuantity: 1,
      })
    ).rejects.toThrow("No puedes solicitar un intercambio o reserva de un artículo publicado por ti mismo");
  });

  it("should place buyer in FIFO waitlist when stock is exhausted", async () => {
    // Buyer 1 reserves the last 2 units
    await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId: buyerId1,
      requestedQuantity: 2,
    });

    const stockAfter = await container.itemStockReader.getItemDetails(itemId);
    expect(stockAfter?.quantityAvailable).toBe(0);

    // Buyer 2 attempts to request 1 unit -> goes to FIFO queue!
    const queueRes = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId: buyerId2,
      requestedQuantity: 1,
    });

    expect(queueRes.status).toBe("WAITLIST_QUEUED");
    expect(queueRes.queuePosition).toBe(1);

    // Buyer 2 funds MUST NOT be locked while in queue
    const buyer2Bal = await container.walletService.getAvailableBalance(buyerId2);
    expect(buyer2Bal.availableTL).toBe(50);
    expect(buyer2Bal.lockedTL).toBe(0);
  });

  it("should support solidarity donations with 0 TL locked", async () => {
    const donationItemId = crypto.randomUUID();
    container.itemStockReader.addItem({
      id: donationItemId,
      sellerId,
      title: "Bata de Laboratorio Química (Donación)",
      category: CategoryEnum.BATAS,
      unitPriceTL: 0,
      isSolidarityDonation: true,
      quantityAvailable: 1,
    });

    const res = await container.requestItemEscrowUseCase.execute({
      itemId: donationItemId,
      buyerId: buyerId1,
      requestedQuantity: 1,
    });

    expect(res.success).toBe(true);
    expect(res.totalTL).toBe(0);

    const buyerBal = await container.walletService.getAvailableBalance(buyerId1);
    expect(buyerBal.availableTL).toBe(50);
    expect(buyerBal.lockedTL).toBe(0);
  });

  it("should cancel escrow without penalty and restore stock to inventory", async () => {
    const res = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId: buyerId1,
      requestedQuantity: 1,
    });

    expect(res.escrowId).toBeDefined();

    // Cancel escrow
    const cancelRes = await container.cancelEscrowUseCase.execute({
      escrowId: res.escrowId!,
      userId: buyerId1,
    });

    expect(cancelRes.success).toBe(true);
    expect(cancelRes.newStatus).toBe(EscrowStatus.CANCELLED_FREE);
    expect(cancelRes.penaltyApplied).toBe(false);

    // Buyer funds should be fully restored to available
    const buyerBal = await container.walletService.getAvailableBalance(buyerId1);
    expect(buyerBal.availableTL).toBe(50);
    expect(buyerBal.lockedTL).toBe(0);

    // Stock should be restored
    const item = await container.itemStockReader.getItemDetails(itemId);
    expect(item?.quantityAvailable).toBe(2);
  });

  it("should process expired escrows past 72h window and restore funds", async () => {
    const res = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId: buyerId1,
      requestedQuantity: 1,
    });

    // Simulate time forward by 73 hours
    const futureDate = new Date(Date.now() + 73 * 60 * 60 * 1000);
    const expiredRes = await container.processExpiredEscrowsUseCase.execute(futureDate);

    expect(expiredRes.processedCount).toBe(1);
    expect(expiredRes.expiredEscrowIds).toContain(res.escrowId);

    // Buyer funds restored
    const buyerBal = await container.walletService.getAvailableBalance(buyerId1);
    expect(buyerBal.availableTL).toBe(50);
    expect(buyerBal.lockedTL).toBe(0);
  });
});
