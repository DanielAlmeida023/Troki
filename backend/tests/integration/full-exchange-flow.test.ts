import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { createContainer, AppContainer } from "../../src/core/container.js";
import {
  CategoryEnum,
  EscrowStatus,
  AttireColorEnum,
  AttireUpperEnum,
} from "../../src/shared/contracts/exchange-contracts.js";

describe("INTEGRATION: Complete Troki Exchange Flow (Dev 2 Scope: M6-M11)", () => {
  let container: AppContainer;
  const sellerId = crypto.randomUUID();
  const buyerId = crypto.randomUUID();
  const itemId = crypto.randomUUID();

  beforeEach(() => {
    container = createContainer();
  });

  it("should run full end-to-end lifecycle: Seed -> Escrow Lock -> Safe Point -> Dynamic QR -> Gamification & Cert", async () => {
    // ------------------------------------------------------------------------
    // STEP 1: Wallet Seed Claiming (M6)
    // ------------------------------------------------------------------------
    const sellerSeed = await container.walletController.claimSeed(sellerId);
    const buyerSeed = await container.walletController.claimSeed(buyerId);
    expect(sellerSeed.balance).toBe(50);
    expect(buyerSeed.balance).toBe(50);

    // ------------------------------------------------------------------------
    // STEP 2: Catalog item setup & Escrow request (M7)
    // ------------------------------------------------------------------------
    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Bata de Laboratorio de Química",
      category: CategoryEnum.BATAS,
      unitPriceTL: 25,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    const escrowResult = await container.escrowController.requestItem({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });

    expect(escrowResult.success).toBe(true);
    expect(escrowResult.status).toBe(EscrowStatus.LOCKED_72H);
    expect(escrowResult.totalTL).toBe(25);
    const escrowId = escrowResult.escrowId!;

    // Verify buyer wallet locked 25 TL
    let buyerBal = await container.walletController.getMyWallet(buyerId);
    expect(buyerBal.balanceAvailable).toBe(25);
    expect(buyerBal.balanceLocked).toBe(25);
    expect(buyerBal.totalBalance).toBe(50);

    // ------------------------------------------------------------------------
    // STEP 3: Safe Point Coordination with Zero Free-Text (M8)
    // ------------------------------------------------------------------------
    const meetingTime = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
    const proposal = await container.meetingController.propose({
      escrowId,
      userId: buyerId,
      safePointId: "SP-BIB-CENTRAL",
      scheduledAt: meetingTime,
      attire: {
        color: AttireColorEnum.AZUL,
        upper: AttireUpperEnum.CASACA,
      },
    });

    const confirmation = await container.meetingController.accept({
      meetingId: proposal.meetingId,
      userId: sellerId,
      attire: {
        color: AttireColorEnum.NEGRO,
        upper: AttireUpperEnum.POLO,
      },
    });

    expect(confirmation.status).toBe(EscrowStatus.MEETING_SCHEDULED);

    // ------------------------------------------------------------------------
    // STEP 4: Physical Totem Check-in with Haversine GPS Geofence (M9)
    // ------------------------------------------------------------------------
    // Buyer check-in at Biblioteca Central (-12.0694, -77.0801)
    const checkinBuyer = await container.verificationController.totemCheckin({
      escrowId,
      userId: buyerId,
      userLatitude: -12.06942,
      userLongitude: -77.08011,
      totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
    });
    expect(checkinBuyer.newStatus).toBe(EscrowStatus.CHECKED_IN_ONE);

    // Seller check-in at Biblioteca Central
    const checkinSeller = await container.verificationController.totemCheckin({
      escrowId,
      userId: sellerId,
      userLatitude: -12.06939,
      userLongitude: -77.08008,
      totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
    });
    expect(checkinSeller.newStatus).toBe(EscrowStatus.CHECKED_IN_BOTH);

    // ------------------------------------------------------------------------
    // STEP 5: Ephemeral Dynamic QR Generation & Scanning (M9 & M6)
    // ------------------------------------------------------------------------
    const qrData = await container.verificationController.generateQR({
      escrowId,
      userId: sellerId,
    });
    expect(qrData.token).toBeDefined();

    const redeemResult = await container.verificationController.redeemQR({
      escrowId,
      scannerUserId: buyerId,
      qrToken: qrData.token,
    });

    expect(redeemResult.success).toBe(true);
    expect(redeemResult.status).toBe(EscrowStatus.COMPLETED);
    expect(redeemResult.safePointBonusEarnedTL).toBe(5);

    // ------------------------------------------------------------------------
    // STEP 6: Verify Final Wallets & Ledger Hash Chain (M6)
    // ------------------------------------------------------------------------
    buyerBal = await container.walletController.getMyWallet(buyerId);
    const sellerBal = await container.walletController.getMyWallet(sellerId);

    // Buyer: 50 - 25 + 5 safe point bonus = 30 TL
    expect(buyerBal.balanceAvailable).toBe(30);
    expect(buyerBal.balanceLocked).toBe(0);

    // Seller: 50 + 25 + 5 safe point bonus = 80 TL
    expect(sellerBal.balanceAvailable).toBe(80);
    expect(sellerBal.balanceLocked).toBe(0);

    // Verify ledger hash chain integrity for both
    const buyerWallet = await container.walletRepo.findByUserId(buyerId);
    const sellerWallet = await container.walletRepo.findByUserId(sellerId);
    const buyerIntegrity = await container.ledgerRepo.verifyChainIntegrity(buyerWallet!.id);
    const sellerIntegrity = await container.ledgerRepo.verifyChainIntegrity(sellerWallet!.id);
    expect(buyerIntegrity.isValid).toBe(true);
    expect(sellerIntegrity.isValid).toBe(true);

    // ------------------------------------------------------------------------
    // STEP 7: Gamification & Environmental Impact (M10)
    // ------------------------------------------------------------------------
    const buyerImpact = await container.gamificationController.getMyImpact(buyerId);
    expect(buyerImpact.totalExchanges).toBe(1);
    expect(buyerImpact.totalCo2eSavedKg).toBeGreaterThan(0);
    expect(buyerImpact.badges.some((b) => b.id === "NOVATO")).toBe(true);

    // Public Kiosk Totem Metrics
    const kiosk = await container.gamificationController.getKioskMetrics();
    expect(kiosk.totalExchangesCompleted).toBeGreaterThanOrEqual(1);

    // Digital Certificate
    const certificate = await container.gamificationController.getCertificate(
      buyerId,
      "Diego Alva"
    );
    expect(certificate.studentName).toBe("Diego Alva");
    expect(certificate.totalExchanges).toBe(1);
    expect(certificate.verificationHash).toHaveLength(64);
  });
});
