import crypto from "node:crypto";
import type { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import type { IFifoQueueRepository } from "../repositories/IFifoQueueRepository.js";
import type { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { EscrowStatus, type IItemStockReaderContract } from "../../../shared/contracts/exchange-contracts.js";
import { EscrowContract } from "../domain/EscrowContract.js";

/**
 * RF-ESC-005: Promoción automática del primer estudiante en la cola FIFO
 * cuando se libera stock por cancelación, expiración, rechazo o inasistencia.
 */
export async function promoteNextInFifoQueue(params: {
  itemId: string;
  sellerId: string;
  unitPriceTL: number;
  isSolidarityDonation: boolean;
  fifoRepo?: IFifoQueueRepository;
  escrowRepo: IEscrowRepository;
  walletService: TrokilinesLedgerService;
  itemStockReader?: IItemStockReaderContract;
}): Promise<string | undefined> {
  const {
    itemId,
    sellerId,
    unitPriceTL,
    isSolidarityDonation,
    fifoRepo,
    escrowRepo,
    walletService,
    itemStockReader,
  } = params;

  if (!fifoRepo || !itemStockReader) {
    return undefined;
  }

  const waitingList = await fifoRepo.getWaitingEntries(itemId);
  if (waitingList.length === 0) {
    return undefined;
  }

  for (const candidate of waitingList) {
    const stockCheck = await itemStockReader.checkStockAvailability(
      itemId,
      candidate.requestedQuantity,
    );
    if (!stockCheck.isAvailable) {
      continue;
    }

    const totalTL = isSolidarityDonation ? 0 : unitPriceTL * candidate.requestedQuantity;
    const balance = await walletService.getAvailableBalance(candidate.buyerId);
    if (balance.availableTL < totalTL) {
      // Candidate lacks funds at promotion time; skip to next eligible candidate in queue
      continue;
    }

    if (typeof itemStockReader.reserveStock === "function") {
      const reserved = await itemStockReader.reserveStock(itemId, candidate.requestedQuantity);
      if (!reserved) {
        continue;
      }
    } else if (typeof itemStockReader.getItemDetails === "function") {
      const item = await itemStockReader.getItemDetails(itemId);
      if (!item || item.quantityAvailable < candidate.requestedQuantity) {
        continue;
      }
      item.quantityAvailable -= candidate.requestedQuantity;
    }

    candidate.status = "FULFILLED";
    await fifoRepo.save(candidate);

    const promotedEscrowId = crypto.randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();

    if (totalTL > 0) {
      await walletService.lockEscrowFunds(candidate.buyerId, promotedEscrowId, totalTL);
    }

    const promotedEscrow = new EscrowContract({
      id: promotedEscrowId,
      buyerId: candidate.buyerId,
      sellerId,
      itemId,
      quantityCommitted: candidate.requestedQuantity,
      unitPriceTL,
      totalAmountTL: totalTL,
      isSolidarityDonation,
      status: EscrowStatus.LOCKED_72H,
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    await escrowRepo.create(promotedEscrow);
    return promotedEscrow.id;
  }

  return undefined;
}
