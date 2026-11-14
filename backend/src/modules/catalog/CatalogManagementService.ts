import { DAYS_60, type Clock } from '../../shared/clock.js';
import { invariant } from '../../shared/contracts/error-contracts.js';
import type { IItemStockReaderContract } from '../../shared/contracts/exchange-contracts.js';
import type { IItemInventoryWriter } from '../../shared/contracts/integration-contracts.js';
import type {
  CreateItemInput,
  PatchItemInput,
} from '../../shared/contracts/marketplace-contracts.js';
import { patchItemSchema } from '../../shared/contracts/marketplace-contracts.js';
import type { IUnitOfWork, SqlClient } from '../../shared/db/unit-of-work.js';
import { Quantity } from '../../shared/value-objects.js';
import type { IValuationEngine } from '../../shared/contracts/valuation-contracts.js';
import { validateSpecs } from '../../shared/contracts/marketplace-specifications.js';
import type { IItemRepository } from './domain/repositories/IItemRepository.js';
import { CreateItemUseCase } from './use-cases/CreateItemUseCase.js';
import { updateTotalStock } from './use-cases/UpdateStockUseCase.js';
export class CatalogManagementService implements IItemStockReaderContract, IItemInventoryWriter {
  constructor(
    private readonly db: IUnitOfWork,
    private readonly repos: (tx: SqlClient) => IItemRepository,
    private readonly valuation: IValuationEngine,
    private readonly clock: Clock,
  ) {}
  create(owner: string, input: CreateItemInput) {
    return this.db.run({ userId: owner }, (tx) =>
      new CreateItemUseCase(this.valuation, this.clock).execute(owner, input, this.repos(tx), tx),
    );
  }
  get(id: string, userId?: string) {
    return this.db.run({ userId }, async (tx) => {
      const item = await this.repos(tx).findById(id);
      invariant(
        item &&
          (item.owner_id === userId ||
            (item.status === 'ACTIVE' && item.expires_at > this.clock.now())),
        404,
        'ITEM_NOT_FOUND',
        'Publicación no disponible.',
      );
      return item;
    });
  }
  listByOwner(owner: string) {
    return this.db.run({ userId: owner }, async (tx) => {
      const repo = this.repos(tx);
      return repo.findByOwner ? repo.findByOwner(owner) : [];
    });
  }
  patch(owner: string, id: string, input: PatchItemInput) {
    input = patchItemSchema.parse(input);
    return this.db.run({ userId: owner }, async (tx) => {
      const repo = this.repos(tx);
      const item = await repo.findById(id, true);
      invariant(item, 404, 'ITEM_NOT_FOUND', 'Publicación no encontrada.');
      invariant(item.owner_id === owner, 403, 'NOT_OWNER', 'Solo el autor puede editar.');
      // Existing reserved units keep their terms. Replenishment and descriptive edits remain usable.
      const changesReservedTerms =
        input.condition !== undefined ||
        input.specs !== undefined ||
        input.preferredSafePoint !== undefined ||
        input.isSolidarityDonation !== undefined ||
        input.customPriceTL !== undefined ||
        input.imageIds !== undefined;
      invariant(
        item.quantity_reserved === 0 || !changesReservedTerms,
        409,
        'ACTIVE_RESERVATIONS',
        'No se puede editar una publicación con reservas activas.',
      );
      if (input.title !== undefined) item.title = input.title;
      if (input.description !== undefined) item.description = input.description;
      if (input.specs !== undefined) item.specs = validateSpecs(item.category, input.specs);
      if (input.condition !== undefined) item.condition = input.condition;
      if (input.operationalChecklist !== undefined)
        item.operational_checklist = input.operationalChecklist;
      if (input.preferredSafePoint !== undefined)
        item.preferred_safe_point = input.preferredSafePoint;
      if (input.isSolidarityDonation !== undefined)
        item.is_solidarity_donation = input.isSolidarityDonation;
      const reprice =
        input.condition !== undefined ||
        input.customPriceTL !== undefined ||
        input.isSolidarityDonation !== undefined;
      if (reprice)
        item.unit_price_tl = (
          await this.valuation.execute(
            {
              category: item.category,
              condition: item.condition,
              isSolidarityDonation: item.is_solidarity_donation,
              customPriceTL: input.customPriceTL,
            },
            tx,
          )
        ).unitPriceTL;
      if (input.quantityTotal !== undefined) updateTotalStock(item, input.quantityTotal);
      if (input.status) item.status = input.status;
      item.last_activity_at = this.clock.now();
      item.expires_at = new Date(item.last_activity_at.getTime() + DAYS_60);
      await repo.update(item);
      if (input.imageIds) {
        await repo.replaceImages(id, owner, input.imageIds);
        item.image_ids = input.imageIds;
      }
      return item;
    });
  }
  pause(owner: string, id: string): Promise<void> {
    return this.db.run({ userId: owner }, async (tx) => {
      const repo = this.repos(tx);
      const item = await repo.findById(id, true);
      invariant(item, 404, 'ITEM_NOT_FOUND', 'Publicación no encontrada.');
      invariant(item.owner_id === owner, 403, 'NOT_OWNER', 'Solo el autor puede pausar.');
      // Existing escrows continue; only new reservations stop.
      item.status = 'PAUSED';
      await repo.update(item);
    });
  }
  delete(owner: string, id: string): Promise<void> {
    return this.db.run({ userId: owner }, async (tx) => {
      const repo = this.repos(tx);
      const item = await repo.findById(id, true);
      invariant(item, 404, 'ITEM_NOT_FOUND', 'Publicación no encontrada.');
      invariant(item.owner_id === owner, 403, 'NOT_OWNER', 'Solo el autor puede eliminar esta publicación.');
      invariant(
        item.quantity_reserved === 0 && item.quantity_delivered === 0,
        409,
        'ITEM_HAS_ORDERS',
        'No puedes eliminar un artículo que ya ha sido solicitado o tiene entregas registradas. En su lugar, puedes pausarlo.',
      );
      const escrowsRes = await tx.query(
        'SELECT id FROM escrows WHERE item_id = $1 LIMIT 1',
        [id],
      );
      invariant(
        escrowsRes.rowCount === 0,
        409,
        'ITEM_HAS_ESCROWS',
        'No puedes eliminar un artículo con compromisos de entrega o custodia creados. En su lugar, puedes pausarlo.',
      );
      if (repo.delete) {
        await repo.delete(id);
      }
    });
  }
  async checkStockAvailability(id: string, qty: number) {
    Quantity.of(qty);
    invariant(qty > 0, 422, 'INVALID_QUANTITY', 'Solicita al menos una unidad.');
    return this.db.run({ system: true }, async (tx) => {
      const item = await this.repos(tx).findById(id);
      const currentStock = item?.quantity_available ?? 0;
      return {
        isAvailable:
          !!item &&
          item.status === 'ACTIVE' &&
          item.expires_at > this.clock.now() &&
          currentStock >= qty,
        currentStock,
      };
    });
  }
  private async move(
    tx: SqlClient,
    id: string,
    qty: number,
    mode: 'reserve' | 'release' | 'complete',
  ): Promise<void> {
    Quantity.of(qty);
    invariant(qty > 0, 422, 'INVALID_QUANTITY', 'La cantidad debe ser positiva.');
    const result = await tx.query(
      `UPDATE items SET
      quantity_available=quantity_available + $2::integer * $3::integer,
      quantity_reserved=quantity_reserved + $2::integer * $4::integer,
      quantity_delivered=quantity_delivered + $2::integer * $5::integer
      WHERE id=$1 AND ${mode === 'reserve' ? "status='ACTIVE' AND expires_at>$6 AND quantity_available >= $2" : 'quantity_reserved >= $2'} RETURNING id`,
      mode === 'reserve'
        ? [id, qty, -1, 1, 0, this.clock.now()]
        : [id, qty, mode === 'release' ? 1 : 0, -1, mode === 'complete' ? 1 : 0],
    );
    invariant(
      result.rowCount === 1,
      409,
      'STOCK_CONFLICT',
      'La publicación no admite ese movimiento de stock.',
    );
  }
  reserveInTransaction(tx: SqlClient, id: string, qty: number) {
    return this.move(tx, id, qty, 'reserve');
  }
  releaseInTransaction(tx: SqlClient, id: string, qty: number) {
    return this.move(tx, id, qty, 'release');
  }
  completeInTransaction(tx: SqlClient, id: string, qty: number) {
    return this.move(tx, id, qty, 'complete');
  }
  restoreStockOnCancellation(id: string, qty: number) {
    return this.db.run({ system: true }, (tx) => this.releaseInTransaction(tx, id, qty));
  }
}
