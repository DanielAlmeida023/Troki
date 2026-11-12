import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import { IFifoQueueRepository } from "../repositories/IFifoQueueRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import {
  EscrowStatus,
  IItemStockReaderContract,
} from "../../../shared/contracts/exchange-contracts.js";
import type { INeedSettlementPort } from "../../../core/integration-adapters.js";
import { promoteNextInFifoQueue } from "./FifoQueuePromoter.js";

export class ProcessExpiredEscrowsUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService,
    private itemStockReader?: IItemStockReaderContract,
    private needSettlement?: INeedSettlementPort,
    private fifoRepo?: IFifoQueueRepository
  ) {}

  public async execute(referenceDate = new Date()): Promise<{
    processedCount: number;
    expiredEscrowIds: string[];
  }> {
    const expiredList = await this.escrowRepo.findExpired(referenceDate);
    const expiredIds: string[] = [];

    for (const escrow of expiredList) {
      escrow.updateStatus(EscrowStatus.EXPIRED);

      // Refund locked funds
      if (escrow.totalAmountTL > 0) {
        await this.walletService.unlockEscrowFunds(
          escrow.buyerId,
          escrow.id,
          escrow.totalAmountTL
        );
      }

      // Restore stock and promote FIFO queue if applicable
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

      // Settle need commitment as CANCELLED if originated from a Need offer (RF-NEED-007)
      if (escrow.needId && this.needSettlement) {
        await this.needSettlement.settleNeedEscrow(escrow.id, "CANCELLED");
      }

      await this.escrowRepo.save(escrow);
      expiredIds.push(escrow.id);
    }

    return {
      processedCount: expiredIds.length,
      expiredEscrowIds: expiredIds,
    };
  }
}
