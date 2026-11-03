import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import {
  EscrowStatus,
  IItemStockReaderContract,
} from "../../../shared/contracts/exchange-contracts.js";

export class ProcessExpiredEscrowsUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService,
    private itemStockReader?: IItemStockReaderContract
  ) {}

  public async execute(referenceDate = new Date()): Promise<{
    processedCount: number;
    expiredEscrowIds: string[];
  }> {
    const expiredList = await this.escrowRepo.findExpired(referenceDate);
    const expiredIds: string[] = [];

    for (const escrow of expiredList) {
      escrow.updateStatus(EscrowStatus.EXPIRED_72H);

      // Refund locked funds
      if (escrow.totalAmountTL > 0) {
        await this.walletService.unlockEscrowFunds(
          escrow.buyerId,
          escrow.id,
          escrow.totalAmountTL
        );
      }

      // Restore stock
      if (escrow.itemId && this.itemStockReader) {
        await this.itemStockReader.restoreStockOnCancellation(
          escrow.itemId,
          escrow.quantityCommitted
        );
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
