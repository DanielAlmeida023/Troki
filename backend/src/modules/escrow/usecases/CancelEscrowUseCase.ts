import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import { IFifoQueueRepository } from "../repositories/IFifoQueueRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import {
  EscrowStatus,
  IItemStockReaderContract,
} from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";
import { IMeetingRepository } from "../../coordination/repositories/IMeetingRepository.js";

export interface CancelEscrowDTO {
  escrowId: string;
  userId: string;
  reason?: string;
}

export class CancelEscrowUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private fifoRepo: IFifoQueueRepository,
    private walletService: TrokilinesLedgerService,
    private itemStockReader?: IItemStockReaderContract,
    private meetingRepo?: IMeetingRepository
  ) {}

  public async execute(dto: CancelEscrowDTO): Promise<{
    success: boolean;
    escrowId: string;
    newStatus: EscrowStatus;
    penaltyApplied: boolean;
    message: string;
  }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    if (escrow.buyerId !== dto.userId && escrow.sellerId !== dto.userId) {
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_ESCROW_CANCEL",
        "Solo las partes involucradas en el intercambio pueden solicitar la cancelación."
      );
    }

    let isLateCancellation = false;

    // Check meeting schedule if available
    if (escrow.meetingId && this.meetingRepo) {
      const meeting = await this.meetingRepo.findById(escrow.meetingId);
      if (meeting) {
        const meetingTime = new Date(meeting.scheduledAt).getTime();
        const now = Date.now();
        const diffHours = (meetingTime - now) / (1000 * 60 * 60);

        // Less than 2 hours before scheduled meeting
        if (diffHours < 2 && diffHours > -1) {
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

    // Apply late penalty if applicable (-5 TL)
    if (isLateCancellation) {
      await this.walletService.applyPenalty(
        dto.userId,
        5,
        "LATE_CANCEL_FINE",
        escrow.id
      );
    }

    // Restore stock if item exists
    if (escrow.itemId && this.itemStockReader) {
      await this.itemStockReader.restoreStockOnCancellation(
        escrow.itemId,
        escrow.quantityCommitted
      );

      // Check FIFO queue head
      const nextInQueue = await this.fifoRepo.peekHead(escrow.itemId);
      if (nextInQueue) {
        // Queue head will be eligible for stock
      }
    }

    await this.escrowRepo.save(escrow);

    return {
      success: true,
      escrowId: escrow.id,
      newStatus: nextStatus,
      penaltyApplied: isLateCancellation,
      message: isLateCancellation
        ? "Cancelación tardía procesada. Se aplicó una penalidad de 5 TL por cancelar con menos de 2 horas de anticipación."
        : "Custodia cancelada sin penalidad. Fondos liberados al comprador y stock restituido.",
    };
  }
}
