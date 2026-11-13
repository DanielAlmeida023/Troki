import crypto from 'node:crypto';
import type { SqlClient } from '../../../shared/db/unit-of-work.js';
import type { ITransactionalEscrowPort, IItemInventoryWriter } from '../../../shared/contracts/integration-contracts.js';
import {
  EscrowStatus,
  type AcceptNeedOfferEscrowDTO,
  type EscrowCreationResult,
  type IEscrowServiceContract,
  type RequestItemEscrowDTO,
} from '../../../shared/contracts/exchange-contracts.js';
import { PostgresEscrowRepository } from '../repositories/PostgresEscrowRepository.js';
import { PostgresWalletRepository, PostgresLedgerRepository } from '../../wallet/repositories/PostgresWalletRepository.js';
import { EscrowContract } from '../domain/EscrowContract.js';
import { Wallet } from '../../wallet/domain/Wallet.js';
import { LedgerEntry } from '../../wallet/domain/LedgerEntry.js';
import { Trokilines } from '../../wallet/domain/Trokilines.js';
import {
  DomainHttpException,
  EntityNotFoundException,
  InvalidOperationException,
} from '../../../shared/contracts/error-contracts.js';

export class PostgresTransactionalEscrowPort implements ITransactionalEscrowPort {
  constructor(private readonly inventoryWriter?: IItemInventoryWriter) {}

  public forTransaction(tx: SqlClient): IEscrowServiceContract {
    const escrowRepo = new PostgresEscrowRepository(tx);
    const walletRepo = new PostgresWalletRepository(tx);
    const ledgerRepo = new PostgresLedgerRepository(tx);
    const inventory = this.inventoryWriter;

    return {
      async createFromNeedOffer(dto: AcceptNeedOfferEscrowDTO): Promise<EscrowCreationResult> {
        if (dto.buyerId === dto.sellerId) {
          throw new InvalidOperationException(
            'ERR_SELF_EXCHANGE',
            'No puedes aceptar una oferta dirigida a tu propia necesidad.',
          );
        }

        // RF-ESC-008: Maximum 3 simultaneous active escrows as buyer
        const activeCountRes = await tx.query<{ total: number }>(
          `SELECT count(*)::integer AS total
           FROM escrows
           WHERE buyer_id = $1
             AND status IN ('LOCKED_72H', 'MEETING_SCHEDULED', 'CHECKED_IN_ONE', 'CHECKED_IN_BOTH', 'DISPUTED')`,
          [dto.buyerId],
        );
        if ((activeCountRes.rows[0]?.total ?? 0) >= 3) {
          throw new InvalidOperationException(
            'ERR_MAX_ACTIVE_ESCROWS',
            'Has alcanzado el límite máximo de 3 custodias activas simultáneas como solicitante (RF-ESC-008).',
          );
        }

        const totalTL = dto.isSolidarityDonation ? 0 : dto.unitPriceTL * dto.acceptedQuantity;

        // Ensure buyer has a wallet and sufficient funds
        let buyerWallet = await walletRepo.findByUserId(dto.buyerId);
        const now = new Date();
        const nowIso = now.toISOString();

        if (!buyerWallet) {
          buyerWallet = new Wallet({
            id: crypto.randomUUID(),
            userId: dto.buyerId,
            balanceAvailable: 0,
            balanceLocked: 0,
            seedClaimed: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          await walletRepo.create(buyerWallet);
        }

        if (totalTL > 0) {
          if (!buyerWallet.getAvailable().isGreaterThanOrEqualTo(totalTL)) {
            return {
              success: false,
              status: EscrowStatus.LOCKED_72H,
              errorMessage: `Saldo insuficiente para aceptar la oferta. Requieres ${totalTL} TL y dispones de ${buyerWallet.getAvailable().getAmount()} TL.`,
            };
          }
          buyerWallet.lockFunds(Trokilines.of(totalTL));
          await walletRepo.save(buyerWallet);
        }

        const escrowId = crypto.randomUUID();
        const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();

        const escrow = new EscrowContract({
          id: escrowId,
          buyerId: dto.buyerId,
          sellerId: dto.sellerId,
          needId: dto.needId,
          offerId: dto.offerId,
          quantityCommitted: dto.acceptedQuantity,
          unitPriceTL: dto.unitPriceTL,
          totalAmountTL: totalTL,
          isSolidarityDonation: dto.isSolidarityDonation,
          status: EscrowStatus.LOCKED_72H,
          expiresAt,
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        await escrowRepo.create(escrow);

        if (totalTL > 0) {
          const latestEntry = await ledgerRepo.getLatestEntry(buyerWallet.id);
          const previousHash = latestEntry ? latestEntry.currentHash : 'GENESIS';
          const entry = new LedgerEntry({
            id: crypto.randomUUID(),
            walletId: buyerWallet.id,
            transactionType: 'ESCROW_LOCK',
            amount: -totalTL,
            balanceAfter: buyerWallet.getAvailable().getAmount(),
            referenceId: escrowId,
            previousHash,
            timestamp: nowIso,
          });
          await ledgerRepo.append(entry);
        }

        return {
          success: true,
          escrowId: escrow.id,
          status: EscrowStatus.LOCKED_72H,
          quantityCommitted: dto.acceptedQuantity,
          totalTL,
          expiresAt,
          message: 'Oferta de necesidad aceptada. Custodia de 72 horas iniciada.',
        };
      },

      async createFromItemRequest(dto: RequestItemEscrowDTO): Promise<EscrowCreationResult> {
        const requestedQuantity = dto.requestedQuantity ?? 1;
        // Query item details from items table with row-level lock
        const itemRes = await tx.query<{
          id: string;
          owner_id: string;
          unit_price_tl: number;
          is_solidarity_donation: boolean;
          quantity_available: number;
          status: string;
          expires_at: Date | string;
        }>(
          'SELECT id, owner_id, unit_price_tl, is_solidarity_donation, quantity_available, status, expires_at FROM items WHERE id = $1 FOR UPDATE',
          [dto.itemId],
        );

        if (itemRes.rows.length === 0 || !itemRes.rows[0]) {
          throw new EntityNotFoundException('Artículo de catálogo', dto.itemId);
        }

        const item = itemRes.rows[0];
        if (item.owner_id === dto.buyerId) {
          throw new DomainHttpException({
            status: 403,
            code: 'ERR_SELF_EXCHANGE',
            title: 'Auto-intercambio No Permitido',
            detail: 'No puedes solicitar un intercambio o reserva de un artículo publicado por ti mismo.',
          });
        }

        if (dto.isSolidarityDonation === true && !item.is_solidarity_donation) {
          throw new InvalidOperationException(
            'ERR_SOLIDARITY_MISMATCH',
            'No puedes solicitar como donación solidaria un artículo publicado con precio comercial.',
          );
        }

        const isDonation = item.is_solidarity_donation;
        if (isDonation) {
          const userRes = await tx.query<{ is_freshman: boolean }>(
            'SELECT is_freshman FROM users WHERE id = $1',
            [dto.buyerId],
          );
          if (userRes.rows[0] && !userRes.rows[0].is_freshman) {
            throw new DomainHttpException({
              status: 403,
              code: 'FRESHMAN_REQUIRED',
              title: 'Beneficio Exclusivo para Cachimbos',
              detail:
                'Las donaciones solidarias a 0 TL están reservadas exclusivamente para estudiantes cachimbos verificados.',
            });
          }
        }

        // RF-ESC-008: Maximum 3 simultaneous active escrows as buyer
        const activeCountRes = await tx.query<{ total: number }>(
          `SELECT count(*)::integer AS total
           FROM escrows
           WHERE buyer_id = $1
             AND status IN ('LOCKED_72H', 'MEETING_SCHEDULED', 'CHECKED_IN_ONE', 'CHECKED_IN_BOTH', 'DISPUTED')`,
          [dto.buyerId],
        );
        if ((activeCountRes.rows[0]?.total ?? 0) >= 3) {
          throw new InvalidOperationException(
            'ERR_MAX_ACTIVE_ESCROWS',
            'Has alcanzado el límite máximo de 3 custodias activas simultáneas como solicitante (RF-ESC-008).',
          );
        }

        // Check stock availability
        if (item.quantity_available < requestedQuantity) {
          const dupRes = await tx.query<{ id: string }>(
            "SELECT id FROM fifo_queue WHERE item_id = $1 AND buyer_id = $2 AND status = 'WAITING'",
            [dto.itemId, dto.buyerId],
          );
          if (dupRes.rowCount && dupRes.rowCount > 0) {
            throw new InvalidOperationException(
              'ERR_ALREADY_IN_WAITLIST',
              'Ya te encuentras registrado en la cola de espera FIFO para este artículo.',
            );
          }

          const currentQueueRes = await tx.query<{ total: number }>(
            "SELECT count(*)::integer AS total FROM fifo_queue WHERE item_id = $1 AND status = 'WAITING'",
            [dto.itemId],
          );
          if ((currentQueueRes.rows[0]?.total ?? 0) >= 5) {
            throw new InvalidOperationException(
              'ERR_WAITLIST_FULL',
              'La cola de espera FIFO para este artículo ha alcanzado el máximo de 5 estudiantes (RF-ESC-003).',
            );
          }

          // FIFO waitlist insert
          const queueId = crypto.randomUUID();
          await tx.query(
            `INSERT INTO fifo_queue (id, item_id, buyer_id, requested_quantity, queued_at, status)
             VALUES ($1, $2, $3, $4, now(), 'WAITING')`,
            [queueId, dto.itemId, dto.buyerId, requestedQuantity],
          );
          const countRes = await tx.query<{ count: string }>(
            "SELECT count(*)::text FROM fifo_queue WHERE item_id = $1 AND status = 'WAITING'",
            [dto.itemId],
          );
          const position = parseInt(countRes.rows[0]?.count ?? '1', 10);

          return {
            success: true,
            status: 'WAITLIST_QUEUED',
            queuePosition: position,
            message: `Stock no disponible temporalmente. Has sido colocado en el puesto #${position} de la cola FIFO.`,
          };
        }

        // Stock is available -> reserve in transaction
        if (inventory) {
          await inventory.reserveInTransaction(tx, dto.itemId, requestedQuantity);
        } else {
          await tx.query(
            `UPDATE items
             SET quantity_available = quantity_available - $2,
                 quantity_reserved = quantity_reserved + $2
             WHERE id = $1 AND quantity_available >= $2`,
            [dto.itemId, requestedQuantity],
          );
        }

        const unitPriceTL = dto.unitPriceTL ?? item.unit_price_tl;
        const totalTL = isDonation ? 0 : unitPriceTL * requestedQuantity;

        // Check and lock buyer's funds
        let buyerWallet = await walletRepo.findByUserId(dto.buyerId);
        const now = new Date();
        const nowIso = now.toISOString();

        if (!buyerWallet) {
          buyerWallet = new Wallet({
            id: crypto.randomUUID(),
            userId: dto.buyerId,
            balanceAvailable: 0,
            balanceLocked: 0,
            seedClaimed: false,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          await walletRepo.create(buyerWallet);
        }

        if (totalTL > 0) {
          if (!buyerWallet.getAvailable().isGreaterThanOrEqualTo(totalTL)) {
            throw new InvalidOperationException(
              'ERR_INSUFFICIENT_FUNDS',
              `Saldo insuficiente para reservar. Requieres ${totalTL} TL y dispones de ${buyerWallet.getAvailable().getAmount()} TL.`,
            );
          }
          buyerWallet.lockFunds(Trokilines.of(totalTL));
          await walletRepo.save(buyerWallet);
        }

        const escrowId = crypto.randomUUID();
        const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();

        const escrow = new EscrowContract({
          id: escrowId,
          buyerId: dto.buyerId,
          sellerId: item.owner_id,
          itemId: dto.itemId,
          quantityCommitted: requestedQuantity,
          unitPriceTL,
          totalAmountTL: totalTL,
          isSolidarityDonation: isDonation,
          status: EscrowStatus.LOCKED_72H,
          expiresAt,
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        await escrowRepo.create(escrow);

        if (totalTL > 0) {
          const latestEntry = await ledgerRepo.getLatestEntry(buyerWallet.id);
          const previousHash = latestEntry ? latestEntry.currentHash : 'GENESIS';
          const entry = new LedgerEntry({
            id: crypto.randomUUID(),
            walletId: buyerWallet.id,
            transactionType: 'ESCROW_LOCK',
            amount: -totalTL,
            balanceAfter: buyerWallet.getAvailable().getAmount(),
            referenceId: escrowId,
            previousHash,
            timestamp: nowIso,
          });
          await ledgerRepo.append(entry);
        }

        return {
          success: true,
          escrowId: escrow.id,
          status: EscrowStatus.LOCKED_72H,
          quantityCommitted: requestedQuantity,
          totalTL,
          expiresAt,
          message: 'Custodia de 72 horas creada exitosamente y fondos retenidos.',
        };
      },

      async getEscrowState(escrowId: string) {
        const escrow = await escrowRepo.findById(escrowId);
        if (!escrow) {
          throw new EntityNotFoundException('Contrato de custodia', escrowId);
        }
        return {
          status: escrow.getStatus(),
          meetingScheduled: !!escrow.meetingId,
        };
      },
    };
  }
}
