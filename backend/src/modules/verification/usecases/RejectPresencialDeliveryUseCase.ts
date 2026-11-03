import { z } from "zod";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export const RejectPresencialDeliverySchema = z.object({
  escrowId: z.string().uuid(),
  buyerId: z.string().uuid(),
  reason: z.enum([
    "DEFECTIVE_OR_BROKEN",
    "NOT_AS_DESCRIBED",
    "MISSING_COMPONENTS",
    "INCORRECT_EDITION",
  ]),
});
export type RejectPresencialDeliveryDTO = z.infer<typeof RejectPresencialDeliverySchema>;

export class RejectPresencialDeliveryUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService
  ) {}

  public async execute(dto: RejectPresencialDeliveryDTO): Promise<{
    success: boolean;
    escrowId: string;
    newStatus: EscrowStatus;
    refundedTL: number;
    message: string;
  }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    if (escrow.buyerId !== dto.buyerId) {
      throw new InvalidOperationException(
        "ERR_ONLY_BUYER_CAN_REJECT",
        "Solo el comprador que inspecciona el artículo puede rechazar la entrega física."
      );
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

    // Transition state
    if (currentStatus !== EscrowStatus.CHECKED_IN_BOTH) {
      try {
        escrow.updateStatus(EscrowStatus.CHECKED_IN_BOTH);
      } catch {
        // Continue
      }
    }
    escrow.updateStatus(EscrowStatus.REJECTED_PHYSICAL);
    await this.escrowRepo.save(escrow);

    return {
      success: true,
      escrowId: escrow.id,
      newStatus: EscrowStatus.REJECTED_PHYSICAL,
      refundedTL: escrow.totalAmountTL,
      message:
        "Entrega física rechazada por defecto. Fondos reembolsados íntegramente al comprador sin penalidad.",
    };
  }
}
