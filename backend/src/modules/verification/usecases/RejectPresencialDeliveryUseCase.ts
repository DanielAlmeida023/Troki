import { z } from "zod";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { IFifoQueueRepository } from "../../escrow/repositories/IFifoQueueRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { EscrowStatus, IItemStockReaderContract } from "../../../shared/contracts/exchange-contracts.js";
import {
  DomainHttpException,
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";
import type { INeedSettlementPort } from "../../../core/integration-adapters.js";
import { promoteNextInFifoQueue } from "../../escrow/usecases/FifoQueuePromoter.js";

export const RejectPresencialDeliverySchema = z.object({
  escrowId: z.string().uuid(),
  buyerId: z.string().uuid(),
  reason: z.enum([
    "DEFECTIVE_OR_BROKEN",
    "NOT_AS_DESCRIBED",
    "MISSING_COMPONENTS",
    "INCORRECT_EDITION",
    "WRONG_ITEM",
  ]),
});
export type RejectPresencialDeliveryDTO = z.infer<typeof RejectPresencialDeliverySchema>;

export class RejectPresencialDeliveryUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService,
    private itemStockReader?: IItemStockReaderContract,
    private needSettlement?: INeedSettlementPort,
    private fifoRepo?: IFifoQueueRepository
  ) {}

  public async execute(dto: RejectPresencialDeliveryDTO): Promise<{
    success: boolean;
    escrowId: string;
    status: EscrowStatus;
    newStatus: EscrowStatus;
    refundedTL: number;
    message: string;
  }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    if (escrow.buyerId !== dto.buyerId) {
      throw new DomainHttpException({
        status: 403,
        code: "ERR_ONLY_BUYER_CAN_REJECT",
        title: "No autorizado",
        detail: "Solo el comprador que inspecciona el artículo puede rechazar la entrega física.",
      });
    }

    const currentStatus = escrow.getStatus();
    const canReject =
      currentStatus === EscrowStatus.CHECKED_IN_BOTH ||
      currentStatus === EscrowStatus.CHECKED_IN_ONE ||
      currentStatus === EscrowStatus.MEETING_SCHEDULED;

    if (!canReject) {
      throw new InvalidOperationException(
        "ERR_CANNOT_REJECT_IN_CURRENT_STATE",
        `No se puede rechazar el artículo en el estado actual: ${currentStatus}.`
      );
    }

    // Refund locked funds to buyer in full
    if (escrow.totalAmountTL > 0) {
      await this.walletService.unlockEscrowFunds(
        escrow.buyerId,
        escrow.id,
        escrow.totalAmountTL
      );
    }

    // Restore item stock and promote FIFO queue if applicable
    if (escrow.itemId && this.itemStockReader) {
      await this.itemStockReader.restoreStockOnCancellation(
        escrow.itemId,
        escrow.quantityCommitted
      );
      await promoteNextInFifoQueue({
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

    // Settle need commitment as CANCELLED if originated from a Need offer
    if (escrow.needId && this.needSettlement) {
      await this.needSettlement.settleNeedEscrow(escrow.id, "CANCELLED");
    }

    escrow.updateStatus(EscrowStatus.REJECTED_PHYSICAL);
    await this.escrowRepo.save(escrow);

    return {
      success: true,
      escrowId: escrow.id,
      status: EscrowStatus.REJECTED_PHYSICAL,
      newStatus: EscrowStatus.REJECTED_PHYSICAL,
      refundedTL: escrow.totalAmountTL,
      message:
        "Entrega física rechazada por defecto. Fondos reembolsados íntegramente al comprador sin penalidad.",
    };
  }
}
