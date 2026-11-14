import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { createContainer, type AppContainer } from "../../src/core/container.js";
import {
  AttireColorEnum,
  AttireUpperEnum,
  CategoryEnum,
  EscrowStatus,
} from "../../src/shared/contracts/exchange-contracts.js";
import { BadgeId } from "../../src/modules/gamification/domain/Badge.js";

describe("Auditoría Integral Backend: Flujos Inter-Modulares, BVA y Reglas de Negocio", () => {
  let container: AppContainer;
  const sellerId = crypto.randomUUID();
  const buyerId = crypto.randomUUID();

  beforeEach(async () => {
    container = createContainer();
    await container.creditSeedBonusUseCase.execute(sellerId);
    await container.creditSeedBonusUseCase.execute(buyerId);
  });

  it("TC-BVA-05 (RF-ESC-003 / RF-ESC-005): limita la cola FIFO a 5 usuarios, bloquea duplicados y auto-promueve al #1 al cancelar", async () => {
    const itemId = crypto.randomUUID();
    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Calculadora Científica Casio",
      category: CategoryEnum.CALCULADORAS,
      unitPriceTL: 20,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    // Buyer 0 reserves the only available unit
    const activeEscrow = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });
    expect(activeEscrow.status).toBe(EscrowStatus.LOCKED_72H);

    // 5 students join the FIFO waitlist
    const waiterIds: string[] = [];
    for (let i = 1; i <= 5; i++) {
      const waiterId = crypto.randomUUID();
      waiterIds.push(waiterId);
      await container.creditSeedBonusUseCase.execute(waiterId);

      const qRes = await container.requestItemEscrowUseCase.execute({
        itemId,
        buyerId: waiterId,
        requestedQuantity: 1,
      });
      expect(qRes.status).toBe("WAITLIST_QUEUED");
      expect(qRes.queuePosition).toBe(i);
    }

    // Duplicate waitlist attempt by waiter #1 must fail
    await expect(
      container.requestItemEscrowUseCase.execute({
        itemId,
        buyerId: waiterIds[0]!,
        requestedQuantity: 1,
      })
    ).rejects.toThrow("Ya te encuentras registrado en la cola de espera FIFO");

    // 6th student attempt must fail (BVA limit = 5)
    const sixthBuyer = crypto.randomUUID();
    await container.creditSeedBonusUseCase.execute(sixthBuyer);
    await expect(
      container.requestItemEscrowUseCase.execute({
        itemId,
        buyerId: sixthBuyer,
        requestedQuantity: 1,
      })
    ).rejects.toThrow("máximo de 5 estudiantes");

    // Now Buyer 0 cancels their active escrow -> Waiter #1 must be auto-promoted to LOCKED_72H!
    const cancelRes = await container.cancelEscrowUseCase.execute({
      escrowId: activeEscrow.escrowId!,
      userId: buyerId,
    });

    expect(cancelRes.newStatus).toBe(EscrowStatus.CANCELLED_FREE);
    expect(cancelRes.promotedEscrowId).toBeDefined();

    const promoted = await container.escrowRepo.findById(cancelRes.promotedEscrowId!);
    expect(promoted?.buyerId).toBe(waiterIds[0]);
    expect(promoted?.getStatus()).toBe(EscrowStatus.LOCKED_72H);

    // Waiter #1's 20 TL are now locked in escrow
    const waiter1Bal = await container.walletService.getAvailableBalance(waiterIds[0]!);
    expect(waiter1Bal.availableTL).toBe(30);
    expect(waiter1Bal.lockedTL).toBe(20);
  });

  it("TC-BVA-06 (RF-ESC-008): aplica límite máximo de 3 custodias activas simultáneas por comprador", async () => {
    for (let i = 1; i <= 3; i++) {
      const id = crypto.randomUUID();
      container.itemStockReader.addItem({
        id,
        sellerId,
        title: `Artículo ${i}`,
        category: CategoryEnum.ACCESORIOS,
        unitPriceTL: 10,
        isSolidarityDonation: false,
        quantityAvailable: 1,
      });
      const res = await container.requestItemEscrowUseCase.execute({
        itemId: id,
        buyerId,
        requestedQuantity: 1,
      });
      expect(res.status).toBe(EscrowStatus.LOCKED_72H);
    }

    // 4th active escrow must be rejected
    const fourthItemId = crypto.randomUUID();
    container.itemStockReader.addItem({
      id: fourthItemId,
      sellerId,
      title: "Artículo 4",
      category: CategoryEnum.ACCESORIOS,
      unitPriceTL: 10,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    await expect(
      container.requestItemEscrowUseCase.execute({
        itemId: fourthItemId,
        buyerId,
        requestedQuantity: 1,
      })
    ).rejects.toThrow("límite máximo de 3 custodias activas simultáneas");
  });

  it("TC-BVA-07 (RF-ESC-006 / RF-ESC-007 / D-06): cancelación tardía (< 6h) aplica multa -5 TL al infractor y compensación +5 TL a la contraparte", async () => {
    const itemId = crypto.randomUUID();
    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Bata de Laboratorio",
      category: CategoryEnum.BATAS,
      unitPriceTL: 20,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    const escrowRes = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });
    const escrowId = escrowRes.escrowId!;

    // Schedule confirmed meeting 4 hours from now (< 6h threshold)
    const scheduledAt = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();
    const prop = await container.proposeMeetingUseCase.execute({
      escrowId,
      userId: buyerId,
      safePointId: "TINKUY", // Also verifies Dev1 -> Dev2 SafePoint alias resolution
      scheduledAt,
      attire: { color: AttireColorEnum.AZUL, upper: AttireUpperEnum.POLO },
    });
    await container.acceptMeetingUseCase.execute({
      meetingId: prop.meetingId,
      userId: sellerId,
      attire: { color: AttireColorEnum.NEGRO, upper: AttireUpperEnum.CASACA },
    });

    // Buyer cancels 4h before meeting -> Late cancellation!
    const cancelRes = await container.cancelEscrowUseCase.execute({
      escrowId,
      userId: buyerId,
    });

    expect(cancelRes.newStatus).toBe(EscrowStatus.CANCELLED_LATE);
    expect(cancelRes.penaltyApplied).toBe(true);

    // Buyer: 50 TL - 5 TL fine = 45 TL available, 0 locked
    const buyerBal = await container.walletService.getAvailableBalance(buyerId);
    expect(buyerBal.availableTL).toBe(45);
    expect(buyerBal.lockedTL).toBe(0);

    // Seller (affected counterparty): 50 TL + 5 TL compensation = 55 TL available
    const sellerBal = await container.walletService.getAvailableBalance(sellerId);
    expect(sellerBal.availableTL).toBe(55);

    // Infraction recorded for buyer
    expect(await container.govRepo.getInfractionsCount(buyerId)).toBe(1);
  });

  it("TC-BVA-08 (RF-QR-001): impide que un mismo usuario falsifique ambos check-ins presenciales en el tótem", async () => {
    const itemId = crypto.randomUUID();
    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Libro Física Universitaria",
      category: CategoryEnum.LIBROS,
      unitPriceTL: 15,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    const escrowRes = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });
    const escrowId = escrowRes.escrowId!;

    const prop = await container.proposeMeetingUseCase.execute({
      escrowId,
      userId: buyerId,
      safePointId: "SP-BIB-CENTRAL",
      scheduledAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      attire: { color: AttireColorEnum.BLANCO, upper: AttireUpperEnum.POLERA },
    });
    await container.acceptMeetingUseCase.execute({
      meetingId: prop.meetingId,
      userId: sellerId,
      attire: { color: AttireColorEnum.GRIS, upper: AttireUpperEnum.CHOMPA },
    });

    // Buyer checks in once -> CHECKED_IN_ONE
    const first = await container.totemCheckinUseCase.execute({
      escrowId,
      userId: buyerId,
      userLatitude: -12.0694,
      userLongitude: -77.0801,
      totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
    });
    expect(first.newStatus).toBe(EscrowStatus.CHECKED_IN_ONE);

    // Buyer attempts to check in a second time to fake seller's arrival -> 409 ERR_ALREADY_CHECKED_IN
    await expect(
      container.totemCheckinUseCase.execute({
        escrowId,
        userId: buyerId,
        userLatitude: -12.0694,
        userLongitude: -77.0801,
        totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
      })
    ).rejects.toThrow("El comprador ya registró su check-in presencial");
  });

  it("TC-BVA-10 (RN-05 / RF-WAL-006 / RF-VAL-004): bloquea donaciones 0 TL a no-cachimbos, prohíbe bono +5 TL en donaciones y acredita ACV real + MENTOR_CACHIMBO", async () => {
    const regularStudentId = crypto.randomUUID();
    await container.creditSeedBonusUseCase.execute(regularStudentId);
    container.itemStockReader.setUserFreshman(regularStudentId, false);
    container.itemStockReader.setUserFreshman(buyerId, true);

    const donationItemId = crypto.randomUUID();
    container.itemStockReader.addItem({
      id: donationItemId,
      sellerId,
      title: "Bata de Laboratorio Donación Cachimbo",
      category: CategoryEnum.BATAS,
      unitPriceTL: 0,
      isSolidarityDonation: true,
      quantityAvailable: 3,
    });

    // Regular student must be blocked from claiming 0 TL donation
    await expect(
      container.requestItemEscrowUseCase.execute({
        itemId: donationItemId,
        buyerId: regularStudentId,
        requestedQuantity: 1,
      })
    ).rejects.toThrow("exclusivamente para estudiantes cachimbos");

    // Freshman completes 3 solidarity donations of BATAS at a Safe Point
    for (let i = 0; i < 3; i++) {
      const escrowRes = await container.requestItemEscrowUseCase.execute({
        itemId: donationItemId,
        buyerId,
        requestedQuantity: 1,
      });
      const escrowId = escrowRes.escrowId!;

      const prop = await container.proposeMeetingUseCase.execute({
        escrowId,
        userId: buyerId,
        safePointId: "CIA",
        scheduledAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        attire: { color: AttireColorEnum.AZUL, upper: AttireUpperEnum.POLO },
      });
      await container.acceptMeetingUseCase.execute({
        meetingId: prop.meetingId,
        userId: sellerId,
        attire: { color: AttireColorEnum.NEGRO, upper: AttireUpperEnum.CASACA },
      });

      const escrow = (await container.escrowRepo.findById(escrowId))!;
      escrow.recordPartyCheckin("BUYER");
      escrow.recordPartyCheckin("SELLER");
      await container.escrowRepo.save(escrow);
      const qr = await container.generateDynamicQRUseCase.execute({
        escrowId,
        userId: sellerId,
      });
      const redeem = await container.redeemQRCodeUseCase.execute({
        escrowId,
        scannerUserId: buyerId,
        qrToken: qr.token,
      });

      // RN-05: 0 TL Safe Point bonus on 0 TL solidarity donations!
      expect(redeem.safePointBonusEarnedTL).toBe(0);
    }

    // Both wallets must still have exactly 50 TL (no currency minted from 0 TL donations)
    expect((await container.walletService.getAvailableBalance(buyerId)).availableTL).toBe(50);
    expect((await container.walletService.getAvailableBalance(sellerId)).availableTL).toBe(50);

    // Seller must have earned MENTOR_CACHIMBO badge and BATAS ACV metrics (3 * 15.5 = 46.5 kg CO2e)
    const sellerImpact = await container.getUserImpactUseCase.execute(sellerId);
    expect(sellerImpact.cachimboExchanges).toBe(3);
    expect(sellerImpact.totalCo2eSavedKg).toBe(46.5);
    expect(sellerImpact.badges.some((b) => b.id === BadgeId.MENTOR_CACHIMBO)).toBe(true);
  });

  it("AUD-09 (RF-GOV-006): desestimar o sancionar una disputa libera fondos en custodia y restituye el stock del artículo", async () => {
    const itemId = crypto.randomUUID();
    container.itemStockReader.addItem({
      id: itemId,
      sellerId,
      title: "Escalímetro Profesional",
      category: CategoryEnum.DIBUJO,
      unitPriceTL: 15,
      isSolidarityDonation: false,
      quantityAvailable: 1,
    });

    const escrowRes = await container.requestItemEscrowUseCase.execute({
      itemId,
      buyerId,
      requestedQuantity: 1,
    });
    const escrowId = escrowRes.escrowId!;

    const report = await container.submitReportUseCase.execute({
      escrowId,
      reporterUserId: buyerId,
      category: "DEFECTIVE_ITEM",
      description: "El escalímetro tenía las marcas borradas en la escala 1:100.",
    });

    const resolved = await container.resolveDisputeUseCase.execute({
      reportId: report.reportId,
      adminUserId: crypto.randomUUID(),
      resolution: "RESOLVED_DISMISSED",
      notes: "Se verificó el estado funcional aceptable; se cierra custodia restituyendo fondos y stock.",
    });

    expect(resolved.newEscrowStatus).toBe(EscrowStatus.CANCELLED_FREE);

    // Buyer funds must NOT remain trapped in lockedTL!
    const buyerBal = await container.walletService.getAvailableBalance(buyerId);
    expect(buyerBal.availableTL).toBe(50);
    expect(buyerBal.lockedTL).toBe(0);

    // Item stock must be restored to 1
    const itemAfter = await container.itemStockReader.getItemDetails(itemId);
    expect(itemAfter?.quantityAvailable).toBe(1);
  });
});
