import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { createContainer, AppContainer } from "../../src/core/container.js";
import {
  CategoryEnum,
  EscrowStatus,
  AttireColorEnum,
  AttireUpperEnum,
} from "../../src/shared/contracts/exchange-contracts.js";

describe("M9: QR - Presencial Verification & Ephemeral Tokens", () => {
  let container: AppContainer;
  const sellerId = crypto.randomUUID();
  const buyerId = crypto.randomUUID();
  const itemId = crypto.randomUUID();
  let escrowId: string;
  let meetingId: string;

  beforeEach(async () => {
    container = createContainer();

    await container.creditSeedBonusUseCase.execute(sellerId);
    await container.creditSeedBonusUseCase.execute(buyerId);

    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Juego de Escuadras y Escalímetro",
      category: CategoryEnum.DIBUJO,
      unitPriceTL: 12,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    const res = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });
    escrowId = res.escrowId!;

    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const prop = await container.proposeMeetingUseCase.execute({
      escrowId,
      userId: buyerId,
      safePointId: "SP-BIB-CENTRAL",
      scheduledAt: futureDate,
      attire: { color: AttireColorEnum.NEGRO, upper: AttireUpperEnum.POLERA },
    });
    meetingId = prop.meetingId;

    await container.acceptMeetingUseCase.execute({
      meetingId,
      userId: sellerId,
      attire: { color: AttireColorEnum.AZUL, upper: AttireUpperEnum.CASACA },
    });
  });

  async function validateLocations() {
    for (const userId of [buyerId, sellerId]) await container.totemCheckinUseCase.execute({escrowId,userId,userLatitude:-12.06941,userLongitude:-77.08011,totemQrStaticSecret:"TOTEM_SECRET_BIB_CENTRAL_2026"});
  }

  it("should validate totem check-in when within 50m geofence and correct secret", async () => {
    // Biblioteca Central coords: (-12.0694, -77.0801)
    // First party checks in
    const checkin1 = await container.totemCheckinUseCase.execute({
      escrowId,
      userId: buyerId,
      userLatitude: -12.06941,
      userLongitude: -77.08011, // ~1.5 meters away
      totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
    });

    expect(checkin1.newStatus).toBe(EscrowStatus.CHECKED_IN_ONE);
    expect(checkin1.checkedInParties).toBe(1);

    // Second party checks in
    const checkin2 = await container.totemCheckinUseCase.execute({
      escrowId,
      userId: sellerId,
      userLatitude: -12.06942,
      userLongitude: -77.08009,
      totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
    });

    expect(checkin2.newStatus).toBe(EscrowStatus.CHECKED_IN_BOTH);
    expect(checkin2.checkedInParties).toBe(2);
  });

  it("should reject totem check-in if user is beyond 50m geofence", async () => {
    // 500 meters away
    await expect(
      container.totemCheckinUseCase.execute({
        escrowId,
        userId: buyerId,
        userLatitude: -12.064,
        userLongitude: -77.0801,
        totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
      })
    ).rejects.toThrow("Punto Seguro (límite: 50m)");
  });

  it("should generate Ed25519 dynamic QR and settle exchange upon counterparty scan", async () => {
    await validateLocations();
    // Seller generates dynamic QR
    const qrData = await container.generateDynamicQRUseCase.execute({
      escrowId,
      userId: sellerId,
    });

    expect(qrData.token).toBeDefined();
    expect(qrData.fallbackCode).toMatch(/^TRK-[A-Z0-9]{3}$/);
    expect(qrData.expiresInSeconds).toBe(300);

    // Buyer scans QR
    const redeemRes = await container.redeemQRCodeUseCase.execute({
      escrowId,
      scannerUserId: buyerId,
      qrToken: qrData.token,
    });

    expect(redeemRes.success).toBe(true);
    expect(redeemRes.status).toBe(EscrowStatus.COMPLETED);
    expect(redeemRes.safePointBonusEarnedTL).toBe(5);

    // Check final wallet balances:
    // Buyer: 50 - 12 (item) + 5 (safe point) = 43 TL
    // Seller: 50 + 12 (item) + 5 (safe point) = 67 TL
    const buyerBal = await container.walletService.getAvailableBalance(buyerId);
    const sellerBal = await container.walletService.getAvailableBalance(sellerId);
    expect(buyerBal.availableTL).toBe(43);
    expect(sellerBal.availableTL).toBe(67);
  });

  it("should support fallback 6-char manual code redemption", async () => {
    await validateLocations();
    const qrData = await container.generateDynamicQRUseCase.execute({
      escrowId,
      userId: sellerId,
    });

    const redeemRes = await container.redeemQRCodeUseCase.execute({
      escrowId,
      scannerUserId: buyerId,
      fallbackCode: qrData.fallbackCode,
    });

    expect(redeemRes.success).toBe(true);
    expect(redeemRes.status).toBe(EscrowStatus.COMPLETED);
  });

  it.each([[[]], [[buyerId]], [[sellerId]]])("blocks QR and settlement without both check-ins: %j", async (parties) => {
    for (const userId of parties) await container.totemCheckinUseCase.execute({escrowId,userId,userLatitude:-12.06941,userLongitude:-77.08011,totemQrStaticSecret:"TOTEM_SECRET_BIB_CENTRAL_2026"});
    await expect(container.generateDynamicQRUseCase.execute({escrowId,userId:sellerId})).rejects.toThrow("Ambas personas");
    const signed = container.qrSigner.generateEphemeralToken(escrowId,sellerId,"SELLER",300);
    await expect(container.redeemQRCodeUseCase.execute({escrowId,scannerUserId:buyerId,qrToken:signed.token})).rejects.toThrow("Ambas personas");
    expect((await container.walletService.getAvailableBalance(buyerId)).availableTL).toBe(38);
    expect((await container.walletService.getAvailableBalance(sellerId)).availableTL).toBe(50);
  });

  it("should reject expired dynamic QR (> 300s TTL)", async () => {
    await validateLocations();
    // Signer generates expired token (60 seconds in the past, exceeds 10s skew)
    const expiredToken = container.qrSigner.generateEphemeralToken(escrowId, sellerId, "SELLER", -60);

    await expect(
      container.redeemQRCodeUseCase.execute({
        escrowId,
        scannerUserId: buyerId,
        qrToken: expiredToken.token,
      })
    ).rejects.toThrow("El código QR ha expirado");
  });

  it("should allow buyer to reject defective item during physical inspection without penalty", async () => {
    const rejectRes = await container.rejectPresencialDeliveryUseCase.execute({
      escrowId,
      buyerId,
      reason: "DEFECTIVE_OR_BROKEN",
    });

    expect(rejectRes.success).toBe(true);
    expect(rejectRes.newStatus).toBe(EscrowStatus.REJECTED_PHYSICAL);
    expect(rejectRes.refundedTL).toBe(12);

    // Verify buyer received 100% refund
    const buyerBal = await container.walletService.getAvailableBalance(buyerId);
    expect(buyerBal.availableTL).toBe(50);
    expect(buyerBal.lockedTL).toBe(0);
  });
});
