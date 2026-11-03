import crypto from "node:crypto";
import {
  RequestItemEscrowDTO,
  EscrowCreationResult,
  EscrowStatus,
  IItemStockReaderContract,
} from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";
import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import { IFifoQueueRepository } from "../repositories/IFifoQueueRepository.js";
import { EscrowContract } from "../domain/EscrowContract.js";
import { FifoQueueEntry } from "../domain/FifoQueueEntry.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { AsyncLockManager } from "../../../shared/db/unit-of-work.js";

export class RequestItemEscrowUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private fifoRepo: IFifoQueueRepository,
    private walletService: TrokilinesLedgerService,
    private itemStockReader: IItemStockReaderContract,
    private lockManager: AsyncLockManager
  ) {}

  public async execute(dto: RequestItemEscrowDTO): Promise<EscrowCreationResult> {
    return await this.lockManager.acquire(`item_lock_${dto.itemId}`, async () => {
      if (!this.itemStockReader.getItemDetails) {
        throw new InvalidOperationException("ERR_ITEM_DETAILS_UNAVAILABLE", "Lector de inventario no disponible.");
      }
      const item = await this.itemStockReader.getItemDetails(dto.itemId);
      if (!item) {
        throw new EntityNotFoundException("Artículo de catálogo", dto.itemId);
      }

      if (item.sellerId === dto.buyerId) {
        throw new InvalidOperationException(
          "ERR_SELF_EXCHANGE",
          "No puedes solicitar un intercambio o reserva de un artículo publicado por ti mismo."
        );
      }

      // Check stock availability
      if (item.quantityAvailable < dto.requestedQuantity) {
        // Enqueue into FIFO waitlist queue
        const queueEntry = new FifoQueueEntry({
          id: crypto.randomUUID(),
          itemId: dto.itemId,
          buyerId: dto.buyerId,
          requestedQuantity: dto.requestedQuantity,
          queuedAt: new Date().toISOString(),
          status: "WAITING",
        });

        const position = await this.fifoRepo.enqueue(queueEntry);

        return {
          success: true,
          status: "WAITLIST_QUEUED",
          queuePosition: position,
          message: `Stock no disponible temporalmente (${item.quantityAvailable} disponible vs ${dto.requestedQuantity} solicitado). Has sido colocado en el puesto #${position} de la cola FIFO.`,
        };
      }

      // Stock is available -> reserve
      const totalTL = item.isSolidarityDonation ? 0 : item.unitPriceTL * dto.requestedQuantity;

      // Validate buyer has sufficient funds before creating escrow
      const balance = await this.walletService.getAvailableBalance(dto.buyerId);
      if (balance.availableTL < totalTL) {
        throw new InvalidOperationException(
          "ERR_INSUFFICIENT_FUNDS",
          `Saldo insuficiente para reservar. Requieres ${totalTL} TL y dispones de ${balance.availableTL} TL.`
        );
      }

      const escrowId = crypto.randomUUID();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();

      const escrow = new EscrowContract({
        id: escrowId,
        buyerId: dto.buyerId,
        sellerId: item.sellerId,
        itemId: dto.itemId,
        quantityCommitted: dto.requestedQuantity,
        unitPriceTL: item.unitPriceTL,
        totalAmountTL: totalTL,
        isSolidarityDonation: item.isSolidarityDonation,
        status: EscrowStatus.LOCKED_72H,
        expiresAt,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });

      // Update external stock reader / inventory
      item.quantityAvailable -= dto.requestedQuantity;

      // Lock funds in custody if totalTL > 0
      if (totalTL > 0) {
        await this.walletService.lockEscrowFunds(dto.buyerId, escrowId, totalTL);
      }

      await this.escrowRepo.create(escrow);

      return {
        success: true,
        escrowId: escrow.id,
        status: EscrowStatus.LOCKED_72H,
        quantityCommitted: dto.requestedQuantity,
        totalTL,
        expiresAt,
        message: "Custodia de 72 horas creada exitosamente y fondos retenidos.",
      };
    });
  }
}
