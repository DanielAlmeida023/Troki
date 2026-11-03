import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { createContainer, AppContainer } from "../../src/core/container.js";
import {
  CategoryEnum,
  EscrowStatus,
  AttireColorEnum,
  AttireUpperEnum,
  PredefinedMeetingStatus,
} from "../../src/shared/contracts/exchange-contracts.js";

describe("M11: GOV - Governance, Ghosting Penalties & Disputes", () => {
  let container: AppContainer;
  const sellerId = crypto.randomUUID();
  const buyerId = crypto.randomUUID();
  const itemId = crypto.randomUUID();
  let escrowId: string;
  let scheduledMeetingTime: string;

  beforeEach(async () => {
    container = createContainer();

    await container.creditSeedBonusUseCase.execute(sellerId);
    await container.creditSeedBonusUseCase.execute(buyerId);

    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Maqueta Estructura Puente Spaghetti",
      category: CategoryEnum.MAQUETAS,
      unitPriceTL: 18,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    const res = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });
    escrowId = res.escrowId!;

    scheduledMeetingTime = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 mins from now
    const prop = await container.proposeMeetingUseCase.execute({
      escrowId,
      userId: buyerId,
      safePointId: "SP-BIB-CENTRAL",
      scheduledAt: scheduledMeetingTime,
      attire: { color: AttireColorEnum.NEGRO, upper: AttireUpperEnum.POLO },
    });

    await container.acceptMeetingUseCase.execute({
      meetingId: prop.meetingId,
      userId: sellerId,
      attire: { color: AttireColorEnum.BLANCO, upper: AttireUpperEnum.CHOMPA },
    });

    // Buyer checks in at totem, seller does not show up
    await container.totemCheckinUseCase.execute({
      escrowId,
      userId: buyerId,
      userLatitude: -12.0694,
      userLongitude: -77.0801,
      totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
    });

    // Update meeting status
    await container.updateMeetingStatusUseCase.execute({
      meetingId: prop.meetingId,
      userId: buyerId,
      status: PredefinedMeetingStatus.STATUS_AT_TOTEM,
    });
  });

  it("should prevent ghosting penalty before the 15-minute tolerance window expires", async () => {
    // Current time is before tolerance expiration
    const tooEarlyTime = new Date(new Date(scheduledMeetingTime).getTime() + 5 * 60 * 1000);

    await expect(
      container.processGhostingUseCase.execute(escrowId, tooEarlyTime)
    ).rejects.toThrow("Aún no ha transcurrido la ventana de tolerancia de 15 minutos");
  });

  it("should apply automatic ghosting sanctions (-15 TL fine, +5 TL compensation, 100% refund) when tolerance expires", async () => {
    // 20 minutes past scheduled time (tolerance was 15 min)
    const afterToleranceTime = new Date(new Date(scheduledMeetingTime).getTime() + 20 * 60 * 1000);

    const ghostingResult = await container.processGhostingUseCase.execute(
      escrowId,
      afterToleranceTime
    );

    expect(ghostingResult.infractorUserId).toBe(sellerId);
    expect(ghostingResult.victimUserId).toBe(buyerId);
    expect(ghostingResult.penaltyAppliedTL).toBe(15);
    expect(ghostingResult.compensationAwardedTL).toBe(5);
    expect(ghostingResult.newStatus).toBe(EscrowStatus.CANCELLED_NO_SHOW);
    expect(ghostingResult.infractionsTotal).toBe(1);

    // Verify Buyer wallet:
    // Started 50 TL, 18 TL locked, then 100% refunded (+18) + 5 TL compensation = 55 TL available
    const buyerBal = await container.walletService.getAvailableBalance(buyerId);
    expect(buyerBal.availableTL).toBe(55);
    expect(buyerBal.lockedTL).toBe(0);

    // Verify Seller wallet (infractor):
    // Started 50 TL, fined -15 TL = 35 TL available
    const sellerBal = await container.walletService.getAvailableBalance(sellerId);
    expect(sellerBal.availableTL).toBe(35);
  });

  it("should submit a dispute report and place escrow in DISPUTED state", async () => {
    const reportRes = await container.submitReportUseCase.execute({
      escrowId,
      reporterUserId: buyerId,
      category: "GHOSTING",
      description: "Esperé 25 minutos en el totem y el vendedor nunca se presentó ni contestó.",
    });

    expect(reportRes.reportId).toBeDefined();
    expect(reportRes.escrowStatus).toBe(EscrowStatus.DISPUTED);

    const pending = await container.govRepo.listPendingReports();
    expect(pending.some((r) => r.id === reportRes.reportId)).toBe(true);
  });

  it("should allow moderator to resolve dispute and refund buyer in full", async () => {
    const reportRes = await container.submitReportUseCase.execute({
      escrowId,
      reporterUserId: buyerId,
      category: "GHOSTING",
      description: "Vendedor no llegó al punto seguro acordado en el CIA.",
    });

    const adminId = crypto.randomUUID();
    const resolveRes = await container.resolveDisputeUseCase.execute({
      reportId: reportRes.reportId,
      adminUserId: adminId,
      resolution: "RESOLVED_REFUND",
      notes: "Confirmada inasistencia del vendedor por cámaras y registros del tótem.",
    });

    expect(resolveRes.newReportStatus).toBe("RESOLVED_REFUND");
    expect(resolveRes.newEscrowStatus).toBe(EscrowStatus.CANCELLED_FREE);

    // Buyer gets funds unlocked
    const buyerBal = await container.walletService.getAvailableBalance(buyerId);
    expect(buyerBal.availableTL).toBe(50);
    expect(buyerBal.lockedTL).toBe(0);
  });
});
