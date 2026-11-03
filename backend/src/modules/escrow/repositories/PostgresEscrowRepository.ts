import type { SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IEscrowRepository } from './IEscrowRepository.js';
import { EscrowContract, type EscrowContractProps } from '../domain/EscrowContract.js';
import { EscrowStatus } from '../../../shared/contracts/exchange-contracts.js';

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
  created_at: string | Date;
  updated_at: string | Date;
}

export class PostgresEscrowRepository implements IEscrowRepository {
  constructor(private readonly tx: SqlClient) {}

  public async findById(id: string): Promise<EscrowContract | null> {
    const res = await this.tx.query<EscrowRow>(
      `SELECT id, buyer_id, seller_id, item_id, need_id, offer_id,
              quantity_committed, unit_price_tl, total_amount_tl, is_solidarity_donation,
              status, expires_at, meeting_id, created_at, updated_at
       FROM escrows WHERE id = $1`,
      [id],
    );
    if (res.rows.length === 0 || !res.rows[0]) return null;
    return this.mapToDomain(res.rows[0]);
  }

  public async create(escrow: EscrowContract): Promise<void> {
    await this.tx.query(
      `INSERT INTO escrows (
        id, buyer_id, seller_id, item_id, need_id, offer_id,
        quantity_committed, unit_price_tl, total_amount_tl, is_solidarity_donation,
        status, expires_at, meeting_id, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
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
        escrow.createdAt,
        escrow.updatedAt,
      ],
    );
  }

  public async save(escrow: EscrowContract): Promise<void> {
    await this.tx.query(
      `UPDATE escrows
       SET status = $1, meeting_id = $2, updated_at = now()
       WHERE id = $3`,
      [escrow.getStatus(), escrow.meetingId ?? null, escrow.id],
    );
  }

  public async findByUserId(userId: string): Promise<EscrowContract[]> {
    const res = await this.tx.query<EscrowRow>(
      `SELECT id, buyer_id, seller_id, item_id, need_id, offer_id,
              quantity_committed, unit_price_tl, total_amount_tl, is_solidarity_donation,
              status, expires_at, meeting_id, created_at, updated_at
       FROM escrows WHERE buyer_id = $1 OR seller_id = $1 ORDER BY created_at DESC`,
      [userId],
    );
    return res.rows.map(this.mapToDomain);
  }

  public async findExpired(now: Date): Promise<EscrowContract[]> {
    const res = await this.tx.query<EscrowRow>(
      `SELECT id, buyer_id, seller_id, item_id, need_id, offer_id,
              quantity_committed, unit_price_tl, total_amount_tl, is_solidarity_donation,
              status, expires_at, meeting_id, created_at, updated_at
       FROM escrows
       WHERE expires_at <= $1 AND status IN ('LOCKED_72H', 'MEETING_SCHEDULED')`,
      [now.toISOString()],
    );
    return res.rows.map(this.mapToDomain);
  }

  private mapToDomain(row: EscrowRow): EscrowContract {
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
      expiresAt: row.expires_at instanceof Date ? row.expires_at.toISOString() : String(row.expires_at),
      meetingId: row.meeting_id ?? undefined,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
    return new EscrowContract(props);
  }
}
