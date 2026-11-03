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

describe("M8: MEET - Structured Coordination & Zero Free-Text", () => {
  let container: AppContainer;
  const sellerId = crypto.randomUUID();
  const buyerId = crypto.randomUUID();
  const itemId = crypto.randomUUID();
  let escrowId: string;

  beforeEach(async () => {
    container = createContainer();

    await container.creditSeedBonusUseCase.execute(sellerId);
    await container.creditSeedBonusUseCase.execute(buyerId);

    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Calculadora Casio fx-991LA",
      category: CategoryEnum.CALCULADORAS,
      unitPriceTL: 20,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    const res = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });
    escrowId = res.escrowId!;
  });

  it("should list official PUCP safe points", async () => {
    const safePoints = await container.safePointRepo.getAll();
    expect(safePoints.length).toBeGreaterThanOrEqual(5);
    expect(safePoints.some((sp) => sp.id === "SP-BIB-CENTRAL")).toBe(true);
    expect(safePoints.some((sp) => sp.id === "SP-TINKUY-CAF")).toBe(true);
  });

  it("should propose a meeting at a safe point with structured attire", async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const proposal = await container.proposeMeetingUseCase.execute({
      escrowId,
      userId: buyerId,
      safePointId: "SP-BIB-CENTRAL",
      scheduledAt: futureDate,
      attire: {
        color: AttireColorEnum.AZUL,
        upper: AttireUpperEnum.POLERA,
      },
    });

    expect(proposal.meetingId).toBeDefined();
    expect(proposal.safePointName).toContain("Biblioteca Central");

    const meeting = await container.meetingRepo.findById(proposal.meetingId);
    expect(meeting?.buyerAttire?.color).toBe(AttireColorEnum.AZUL);
    expect(meeting?.buyerAttire?.upper).toBe(AttireUpperEnum.POLERA);
    expect(meeting?.isConfirmed).toBe(false);
  });

  it("should reject invalid past meeting dates", async () => {
    const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    await expect(
      container.proposeMeetingUseCase.execute({
        escrowId,
        userId: buyerId,
        safePointId: "SP-BIB-CENTRAL",
        scheduledAt: pastDate,
        attire: {
          color: AttireColorEnum.NEGRO,
          upper: AttireUpperEnum.CASACA,
        },
      })
    ).rejects.toThrow("El horario del encuentro debe ser posterior al momento actual");
  });

  it("should confirm meeting by counterparty and transition escrow to MEETING_SCHEDULED", async () => {
    const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();

    const proposal = await container.proposeMeetingUseCase.execute({
      escrowId,
      userId: buyerId,
      safePointId: "SP-TINKUY-CAF",
      scheduledAt: futureDate,
      attire: {
        color: AttireColorEnum.BLANCO,
        upper: AttireUpperEnum.POLO,
      },
    });

    // Proposer cannot accept their own meeting
    await expect(
      container.acceptMeetingUseCase.execute({
        meetingId: proposal.meetingId,
        userId: buyerId,
        attire: {
          color: AttireColorEnum.BLANCO,
          upper: AttireUpperEnum.POLO,
        },
      })
    ).rejects.toThrow("No puedes aceptar tu propia propuesta");

    // Seller confirms meeting with their attire
    const acceptRes = await container.acceptMeetingUseCase.execute({
      meetingId: proposal.meetingId,
      userId: sellerId,
      attire: {
        color: AttireColorEnum.ROJO,
        upper: AttireUpperEnum.CHOMPA,
      },
    });

    expect(acceptRes.status).toBe(EscrowStatus.MEETING_SCHEDULED);

    const escrow = await container.escrowRepo.findById(escrowId);
    expect(escrow?.getStatus()).toBe(EscrowStatus.MEETING_SCHEDULED);
    expect(escrow?.meetingId).toBe(proposal.meetingId);
  });

  it("should enforce predefined status updates and reject arbitrary strings", async () => {
    const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
    const proposal = await container.proposeMeetingUseCase.execute({
      escrowId,
      userId: buyerId,
      safePointId: "SP-CIA-LOBBY",
      scheduledAt: futureDate,
      attire: {
        color: AttireColorEnum.NEGRO,
        upper: AttireUpperEnum.CAMISA,
      },
    });
    await container.acceptMeetingUseCase.execute({
      meetingId: proposal.meetingId,
      userId: sellerId,
      attire: {
        color: AttireColorEnum.AZUL,
        upper: AttireUpperEnum.CASACA,
      },
    });

    // Valid update
    const updateRes = await container.updateMeetingStatusUseCase.execute({
      meetingId: proposal.meetingId,
      userId: buyerId,
      status: PredefinedMeetingStatus.STATUS_ON_WAY,
    });
    expect(updateRes.newStatus).toBe(PredefinedMeetingStatus.STATUS_ON_WAY);

    // Free text string must fail Zod or domain check
    await expect(
      container.meetingController.updateStatus({
        meetingId: proposal.meetingId,
        userId: buyerId,
        status: "HOLA_ESTOY_EN_EL_BANO",
      })
    ).rejects.toThrow();
  });
});
