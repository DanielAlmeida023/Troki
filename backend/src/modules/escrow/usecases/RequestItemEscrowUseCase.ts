import crypto from "node:crypto";
import {
  RequestItemEscrowDTO,
  EscrowCreationResult,
  EscrowStatus,
  IItemStockReaderContract,
} from "../../../shared/contracts/exchange-contracts.js";
import {
  DomainHttpException,
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";
import { IEscrowRepository } from "../repositories/IEscrowRepository.js";
import { IFifoQueueRepository } from "../repositories/IFifoQueueRepository.js";
import { EscrowContract } from "../domain/EscrowContract.js";
import { FifoQueueEntry } from "../domain/FifoQueueEntry.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { AsyncLockManager } from "../../../shared/db/unit-of-work.js";
import type { IItemStockReader } from "../../../core/integration-adapters.js";

const ACTIVE_ESCROW_STATUSES = new Set<EscrowStatus>([
  EscrowStatus.LOCKED_72H,
  EscrowStatus.MEETING_SCHEDULED,
  EscrowStatus.CHECKED_IN_ONE,
  EscrowStatus.CHECKED_IN_BOTH,
  EscrowStatus.DISPUTED,
]);

export class RequestItemEscrowUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private fifoRepo: IFifoQueueRepository,
    private walletService: TrokilinesLedgerService,
    private itemStockReader: IItemStockReaderContract & Partial<IItemStockReader>,
    private lockManager: AsyncLockManager
  ) {}

  public async execute(dto: RequestItemEscrowDTO): Promise<EscrowCreationResult> {
    const requestedQuantity = dto.requestedQuantity ?? 1;
    return await this.lockManager.acquire(`item_lock_${dto.itemId}`, async () => {
      if (!this.itemStockReader.getItemDetails) {
        throw new InvalidOperationException("ERR_ITEM_DETAILS_UNAVAILABLE", "Lector de inventario no disponible.");
      }
      const item = await this.itemStockReader.getItemDetails(dto.itemId);
      if (!item) {
        throw new EntityNotFoundException("Artículo de catálogo", dto.itemId);
      }

      if (item.sellerId === dto.buyerId) {
        throw new DomainHttpException({
          status: 403,
          code: "ERR_SELF_EXCHANGE",
          title: "Auto-intercambio No Permitido",
          detail: "No puedes solicitar un intercambio o reserva de un artículo publicado por ti mismo.",
        });
      }

      if (dto.isSolidarityDonation === true && !item.isSolidarityDonation) {
        throw new InvalidOperationException(
          "ERR_SOLIDARITY_MISMATCH",
          "No puedes solicitar como donación solidaria un artículo publicado con precio comercial."
        );
      }

      // RF-VAL-004 / DON-01: Solidarity Donations (0 TL) are strictly reserved for verified freshmen
      if (item.isSolidarityDonation && typeof this.itemStockReader.isUserFreshman === "function") {
        const isFreshman = await this.itemStockReader.isUserFreshman(dto.buyerId);
        if (isFreshman === false) {
          throw new DomainHttpException({
            status: 403,
            code: "FRESHMAN_REQUIRED",
            title: "Beneficio Exclusivo para Cachimbos",
            detail: "Las donaciones solidarias a 0 TL están reservadas exclusivamente para estudiantes cachimbos verificados.",
          });
        }
      }

      // RF-ESC-008: Maximum 3 simultaneous active escrows as buyer
      const userEscrows = await this.escrowRepo.findByUserId(dto.buyerId);
      const activeBuyerEscrows = userEscrows.filter(
        (e) => e.buyerId === dto.buyerId && ACTIVE_ESCROW_STATUSES.has(e.getStatus())
      );
      if (activeBuyerEscrows.length >= 3) {
        throw new InvalidOperationException(
          "ERR_MAX_ACTIVE_ESCROWS",
          "Has alcanzado el límite máximo de 3 custodias activas simultáneas como solicitante (RF-ESC-008)."
        );
      }

      // Check stock availability
      if (item.quantityAvailable < requestedQuantity) {
        const waitingEntries = await this.fifoRepo.getWaitingEntries(dto.itemId);
        if (waitingEntries.some((e) => e.buyerId === dto.buyerId)) {
          throw new InvalidOperationException(
            "ERR_ALREADY_IN_WAITLIST",
            "Ya te encuentras registrado en la cola de espera FIFO para este artículo."
          );
        }
        // RF-ESC-003: Maximum 5 students in FIFO waitlist per item
        if (waitingEntries.length >= 5) {
          throw new InvalidOperationException(
            "ERR_WAITLIST_FULL",
            "La cola de espera FIFO para este artículo ha alcanzado el máximo de 5 estudiantes (RF-ESC-003)."
          );
        }

        // Enqueue into FIFO waitlist queue
        const queueEntry = new FifoQueueEntry({
          id: crypto.randomUUID(),
          itemId: dto.itemId,
          buyerId: dto.buyerId,
          requestedQuantity,
          queuedAt: new Date().toISOString(),
          status: "WAITING",
        });

        const position = await this.fifoRepo.enqueue(queueEntry);

        return {
          success: true,
          status: "WAITLIST_QUEUED",
          queuePosition: position,
          message: `Stock no disponible temporalmente (${item.quantityAvailable} disponible vs ${requestedQuantity} solicitado). Has sido colocado en el puesto #${position} de la cola FIFO.`,
        };
      }

      // Stock is available -> reserve
      const totalTL = item.isSolidarityDonation ? 0 : item.unitPriceTL * requestedQuantity;

      // Validate buyer has sufficient funds before creating escrow
      const balance = await this.walletService.getAvailableBalance(dto.buyerId);
      if (balance.availableTL < totalTL) {
        throw new InvalidOperationException(
          "ERR_INSUFFICIENT_FUNDS",
          `Saldo insuficiente para reservar. Requieres ${totalTL} TL y dispones de ${balance.availableTL} TL.`
        );
      }

      if (typeof this.itemStockReader.reserveStock === "function") {
        const reserved = await this.itemStockReader.reserveStock(dto.itemId, requestedQuantity);
        if (!reserved) {
          throw new InvalidOperationException(
            "ERR_STOCK_RESERVATION_FAILED",
            "No se pudo reservar el stock solicitado."
          );
        }
      } else {
        item.quantityAvailable -= requestedQuantity;
      }

      const escrowId = crypto.randomUUID();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();

      const escrow = new EscrowContract({
        id: escrowId,
        buyerId: dto.buyerId,
        sellerId: item.sellerId,
        itemId: dto.itemId,
        quantityCommitted: requestedQuantity,
        unitPriceTL: item.unitPriceTL,
        totalAmountTL: totalTL,
        isSolidarityDonation: item.isSolidarityDonation,
        status: EscrowStatus.LOCKED_72H,
        expiresAt,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });

      // Lock funds in custody if totalTL > 0
      if (totalTL > 0) {
        await this.walletService.lockEscrowFunds(dto.buyerId, escrowId, totalTL);
      }

      await this.escrowRepo.create(escrow);

      return {
        success: true,
        escrowId: escrow.id,
        buyerId: dto.buyerId,
        sellerId: item.sellerId,
        status: EscrowStatus.LOCKED_72H,
        quantityCommitted: dto.requestedQuantity,
        totalTL,
        totalAmountTL: totalTL,
        expiresAt,
        message: "Custodia de 72 horas creada exitosamente y fondos retenidos.",
      };
    });
  }
}
