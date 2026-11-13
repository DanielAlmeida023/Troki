import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import { IFifoQueueRepository } from "../repositories/IFifoQueueRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import {
  EscrowStatus,
  IItemStockReaderContract,
} from "../../../shared/contracts/exchange-contracts.js";
import {
  DomainHttpException,
  EntityNotFoundException,
} from "../../../shared/contracts/error-contracts.js";
import { IMeetingRepository } from "../../coordination/repositories/IMeetingRepository.js";
import type { INeedSettlementPort } from "../../../core/integration-adapters.js";
import type { IGovernanceRepository } from "../../governance/repositories/IGovernanceRepository.js";
import { promoteNextInFifoQueue } from "./FifoQueuePromoter.js";

export interface CancelEscrowDTO {
  escrowId: string;
  userId: string;
  reason?: string;
  referenceTime?: Date;
}

export class CancelEscrowUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private fifoRepo: IFifoQueueRepository,
    private walletService: TrokilinesLedgerService,
    private itemStockReader?: IItemStockReaderContract,
    private meetingRepo?: IMeetingRepository,
    private needSettlement?: INeedSettlementPort,
    private govRepo?: IGovernanceRepository
  ) {}

  public async execute(dto: CancelEscrowDTO): Promise<{
    success: boolean;
    escrowId: string;
    newStatus: EscrowStatus;
    penaltyApplied: boolean;
    promotedEscrowId?: string;
    message: string;
  }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    if (escrow.buyerId !== dto.userId && escrow.sellerId !== dto.userId) {
      throw new DomainHttpException({
        status: 403,
        code: "ERR_UNAUTHORIZED_ESCROW_CANCEL",
        title: "No autorizado",
        detail: "Solo las partes involucradas en el intercambio pueden solicitar la cancelación.",
      });
    }

    let isLateCancellation = false;

    // RF-ESC-006 / RF-ESC-007 / D-06: Less than 6 hours before scheduled meeting triggers late cancellation
    if (escrow.meetingId && this.meetingRepo) {
      const meeting = await this.meetingRepo.findById(escrow.meetingId);
      if (meeting && meeting.isConfirmed) {
        const meetingTime = new Date(meeting.scheduledAt).getTime();
        const now = (dto.referenceTime ?? new Date()).getTime();
        const diffHours = (meetingTime - now) / (1000 * 60 * 60);

        if (diffHours < 6 && diffHours > -1) {
          isLateCancellation = true;
        }
      }
    }

    const nextStatus = isLateCancellation
      ? EscrowStatus.CANCELLED_LATE
      : EscrowStatus.CANCELLED_FREE;

    escrow.updateStatus(nextStatus);

    // Unlock buyer funds if any were locked
    if (escrow.totalAmountTL > 0) {
      await this.walletService.unlockEscrowFunds(
        escrow.buyerId,
        escrow.id,
        escrow.totalAmountTL
      );
    }

    // Apply late penalty (-5 TL to canceller) and compensation (+5 TL to counterparty) per RF-ESC-007 / D-06
    if (isLateCancellation) {
      await this.walletService.applyPenalty(
        dto.userId,
        5,
        "LATE_CANCEL_FINE",
        escrow.id
      );
      const counterpartyId = dto.userId === escrow.buyerId ? escrow.sellerId : escrow.buyerId;
      await this.walletService.applyCompensation(counterpartyId, 5, escrow.id);
      if (this.govRepo) {
        await this.govRepo.recordInfraction(
          dto.userId,
          `Cancelación tardía (< 6h) en custodia #${escrow.id}`
        );
      }
    }

    // Restore stock if item exists and promote FIFO waitlist head (RF-ESC-005)
    let promotedEscrowId: string | undefined;
    if (escrow.itemId && this.itemStockReader) {
      await this.itemStockReader.restoreStockOnCancellation(
        escrow.itemId,
        escrow.quantityCommitted
      );

      promotedEscrowId = await promoteNextInFifoQueue({
        itemId: escrow.itemId,
        sellerId: escrow.sellerId,
        unitPriceTL: escrow.unitPriceTL,
        isSolidarityDonation: escrow.isSolidarityDonation,
        fifoRepo: this.fifoRepo,
        escrowRepo: this.escrowRepo,
        walletService: this.walletService,
        itemStockReader: this.itemStockReader,
      });
    }

    // Settle need commitment as CANCELLED if originated from a Need offer (RF-NEED-007)
    if (escrow.needId && this.needSettlement) {
      await this.needSettlement.settleNeedEscrow(escrow.id, "CANCELLED");
    }

    await this.escrowRepo.save(escrow);

    return {
      success: true,
      escrowId: escrow.id,
      newStatus: nextStatus,
      penaltyApplied: isLateCancellation,
      promotedEscrowId,
      message: isLateCancellation
        ? "Cancelación tardía procesada. Se aplicó una penalidad de 5 TL y compensación de 5 TL a la contraparte por cancelar con menos de 6 horas de anticipación."
        : "Custodia cancelada sin penalidad. Fondos liberados al comprador y stock restituido.",
    };
  }
}
