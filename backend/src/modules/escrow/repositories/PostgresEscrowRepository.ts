import type { IUnitOfWork, SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IEscrowRepository } from './IEscrowRepository.js';
import type { IFifoQueueRepository } from './IFifoQueueRepository.js';
import { EscrowContract, type EscrowContractProps } from '../domain/EscrowContract.js';
import { FifoQueueEntry } from '../domain/FifoQueueEntry.js';
import { EscrowStatus } from '../../../shared/contracts/exchange-contracts.js';

export type DbExecutor = SqlClient | IUnitOfWork;

function withTx<T>(db: DbExecutor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
  if ('query' in db) return work(db);
  return db.run({ system: true }, work);
}

interface EscrowRow {
  id: string;
  buyer_id: string;
  seller_id: string;
  item_id: string | null;
  need_id: string | null;
  offer_id: string | null;
  quantity_committed: number;
  unit_price_tl: number;
  total_amount_tl: number;
  is_solidarity_donation: boolean;
  status: string;
  expires_at: string | Date;
  meeting_id: string | null;
  checked_in_buyer_at: string | Date | null;
  checked_in_seller_at: string | Date | null;
  fallback_code: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

interface FifoQueueRow {
  id: string;
  item_id: string;
  buyer_id: string;
  requested_quantity: number;
  status: 'WAITING' | 'FULFILLED' | 'CANCELLED';
  queued_at: string | Date;
}

const ESCROW_COLUMNS = `
  id, buyer_id, seller_id, item_id, need_id, offer_id,
  quantity_committed, unit_price_tl, total_amount_tl, is_solidarity_donation,
  status, expires_at, meeting_id, checked_in_buyer_at, checked_in_seller_at,
  fallback_code, created_at, updated_at
`;

export class PostgresEscrowRepository implements IEscrowRepository {
  constructor(private readonly db: DbExecutor) {}

  public async getCompletedActivity(userId?: string) {
    return withTx(this.db, async tx => {
      const result = await tx.query<{
        completed: number; deliveries: number; receipts: number; donations: number; participants: number;
      }>(
        `WITH completed AS (
           SELECT buyer_id, seller_id, total_amount_tl, is_solidarity_donation
           FROM escrows WHERE status = 'COMPLETED'
             AND ($1::uuid IS NULL OR buyer_id = $1 OR seller_id = $1)
         )
         SELECT count(*)::integer AS completed,
           count(*) FILTER (WHERE $1::uuid IS NULL OR seller_id = $1)::integer AS deliveries,
           count(*) FILTER (WHERE $1::uuid IS NULL OR buyer_id = $1)::integer AS receipts,
           count(*) FILTER (WHERE ($1::uuid IS NULL OR seller_id = $1)
             AND (is_solidarity_donation OR total_amount_tl = 0))::integer AS donations,
           (SELECT count(DISTINCT id)::integer FROM (
             SELECT buyer_id AS id FROM completed UNION ALL SELECT seller_id FROM completed
           ) parties) AS participants
         FROM completed`,
        [userId ?? null],
      );
      const row = result.rows[0]!;
      return { completedExchanges: row.completed, deliveries: row.deliveries, receipts: row.receipts, donations: row.donations, participants: row.participants };
    });
  }

  public async findById(id: string): Promise<EscrowContract | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<EscrowRow>(
        `SELECT ${ESCROW_COLUMNS} FROM escrows WHERE id = $1`,
        [id],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async create(escrow: EscrowContract): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO escrows (
          id, buyer_id, seller_id, item_id, need_id, offer_id,
          quantity_committed, unit_price_tl, total_amount_tl, is_solidarity_donation,
          status, expires_at, meeting_id, checked_in_buyer_at, checked_in_seller_at,
          fallback_code, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
        [
          escrow.id,
          escrow.buyerId,
          escrow.sellerId,
          escrow.itemId ?? null,
          escrow.needId ?? null,
          escrow.offerId ?? null,
          escrow.quantityCommitted,
          escrow.unitPriceTL,
          escrow.totalAmountTL,
          escrow.isSolidarityDonation,
          escrow.getStatus(),
          escrow.expiresAt,
          escrow.meetingId ?? null,
          escrow.checkedInBuyerAt ?? null,
          escrow.checkedInSellerAt ?? null,
          escrow.fallbackCode ?? null,
          escrow.createdAt,
          escrow.updatedAt,
        ],
      );
    });
  }

  public async save(escrow: EscrowContract): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `UPDATE escrows
         SET status = $1,
             meeting_id = $2,
             checked_in_buyer_at = $3,
             checked_in_seller_at = $4,
             fallback_code = $5,
             updated_at = now()
         WHERE id = $6`,
        [
          escrow.getStatus(),
          escrow.meetingId ?? null,
          escrow.checkedInBuyerAt ?? null,
          escrow.checkedInSellerAt ?? null,
          escrow.fallbackCode ?? null,
          escrow.id,
        ],
      );
    });
  }

  public async findByUserId(userId: string): Promise<EscrowContract[]> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<EscrowRow>(
        `SELECT ${ESCROW_COLUMNS}
         FROM escrows
         WHERE buyer_id = $1 OR seller_id = $1
         ORDER BY created_at DESC`,
        [userId],
      );
      return res.rows.map((r) => this.mapToDomain(r));
    });
  }

  public async findExpired(now: Date): Promise<EscrowContract[]> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<EscrowRow>(
        `SELECT ${ESCROW_COLUMNS}
         FROM escrows
         WHERE expires_at <= $1 AND status IN ('LOCKED_72H', 'MEETING_SCHEDULED')`,
        [now.toISOString()],
      );
      return res.rows.map((r) => this.mapToDomain(r));
    });
  }

  private mapToDomain(row: EscrowRow): EscrowContract {
    const toIso = (val: string | Date | null): string | undefined => {
      if (!val) return undefined;
      return val instanceof Date ? val.toISOString() : String(val);
    };

    const props: EscrowContractProps = {
      id: row.id,
      buyerId: row.buyer_id,
      sellerId: row.seller_id,
      itemId: row.item_id ?? undefined,
      needId: row.need_id ?? undefined,
      offerId: row.offer_id ?? undefined,
      quantityCommitted: row.quantity_committed,
      unitPriceTL: row.unit_price_tl,
      totalAmountTL: row.total_amount_tl,
      isSolidarityDonation: row.is_solidarity_donation,
      status: row.status as EscrowStatus,
      expiresAt: toIso(row.expires_at)!,
      meetingId: row.meeting_id ?? undefined,
      checkedInBuyerAt: toIso(row.checked_in_buyer_at),
      checkedInSellerAt: toIso(row.checked_in_seller_at),
      fallbackCode: row.fallback_code ?? undefined,
      createdAt: toIso(row.created_at)!,
      updatedAt: toIso(row.updated_at)!,
    };
    return new EscrowContract(props);
  }
}

export class PostgresFifoQueueRepository implements IFifoQueueRepository {
  constructor(private readonly db: DbExecutor) {}

  public async enqueue(entry: FifoQueueEntry): Promise<number> {
    return withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO fifo_queue (id, item_id, buyer_id, requested_quantity, status, queued_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          entry.id,
          entry.itemId,
          entry.buyerId,
          entry.requestedQuantity,
          entry.status,
          entry.queuedAt,
        ],
      );
      const countRes = await tx.query<{ total: number }>(
        `SELECT count(*)::integer AS total
         FROM fifo_queue
         WHERE item_id = $1 AND status = 'WAITING'`,
        [entry.itemId],
      );
      return countRes.rows[0]?.total ?? 1;
    });
  }

  public async peekHead(itemId: string): Promise<FifoQueueEntry | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<FifoQueueRow>(
        `SELECT id, item_id, buyer_id, requested_quantity, status, queued_at
         FROM fifo_queue
         WHERE item_id = $1 AND status = 'WAITING'
         ORDER BY queued_at ASC, id ASC
         LIMIT 1`,
        [itemId],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async dequeueHead(itemId: string): Promise<FifoQueueEntry | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<FifoQueueRow>(
        `UPDATE fifo_queue
         SET status = 'FULFILLED'
         WHERE id = (
           SELECT id FROM fifo_queue
           WHERE item_id = $1 AND status = 'WAITING'
           ORDER BY queued_at ASC, id ASC
           LIMIT 1
           FOR UPDATE SKIP LOCKED
         )
         RETURNING id, item_id, buyer_id, requested_quantity, status, queued_at`,
        [itemId],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async getQueuePosition(itemId: string, buyerId: string): Promise<number> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<{ buyer_id: string }>(
        `SELECT buyer_id
         FROM fifo_queue
         WHERE item_id = $1 AND status = 'WAITING'
         ORDER BY queued_at ASC, id ASC`,
        [itemId],
      );
      const idx = res.rows.findIndex((r) => r.buyer_id === buyerId);
      return idx >= 0 ? idx + 1 : 0;
    });
  }

  public async getWaitingEntries(itemId: string): Promise<FifoQueueEntry[]> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<FifoQueueRow>(
        `SELECT id, item_id, buyer_id, requested_quantity, status, queued_at
         FROM fifo_queue
         WHERE item_id = $1 AND status = 'WAITING'
         ORDER BY queued_at ASC, id ASC`,
        [itemId],
      );
      return res.rows.map((r) => this.mapToDomain(r));
    });
  }

  public async save(entry: FifoQueueEntry): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO fifo_queue (id, item_id, buyer_id, requested_quantity, status, queued_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE
         SET status = EXCLUDED.status, requested_quantity = EXCLUDED.requested_quantity`,
        [
          entry.id,
          entry.itemId,
          entry.buyerId,
          entry.requestedQuantity,
          entry.status,
          entry.queuedAt,
        ],
      );
    });
  }

  private mapToDomain(row: FifoQueueRow): FifoQueueEntry {
    return new FifoQueueEntry({
      id: row.id,
      itemId: row.item_id,
      buyerId: row.buyer_id,
      requestedQuantity: row.requested_quantity,
      status: row.status,
      queuedAt: row.queued_at instanceof Date ? row.queued_at.toISOString() : String(row.queued_at),
    });
  }
}
