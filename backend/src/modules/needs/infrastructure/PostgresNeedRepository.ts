import type { SqlClient } from '../../../shared/db/unit-of-work.js';
import type { Need } from '../domain/entities/Need.js';
import type { NeedCommitment, NeedOffer } from '../domain/entities/NeedOffer.js';
import type { INeedRepository } from '../domain/INeedRepository.js';
export const needColumns =
  'n.id,n.owner_id,n.title,n.description,n.category,n.specs,n.preferred_safe_point,n.quantity_needed,n.quantity_pending,n.quantity_committed,n.quantity_received,n.status,n.created_at,n.expires_at';
export class PostgresNeedRepository implements INeedRepository {
  constructor(private readonly tx: SqlClient) {}
  async findNeed(id: string, lock = false) {
    return (
      await this.tx.query<Need>(
        `SELECT ${needColumns} FROM needs n WHERE id=$1 ${lock ? 'FOR UPDATE' : ''}`,
        [id],
      )
    ).rows[0];
  }
  async insertNeed(n: Need): Promise<void> {
    await this.tx.query(
      `INSERT INTO needs(id,owner_id,title,description,category,specs,preferred_safe_point,quantity_needed,quantity_pending,created_at,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$8,$9,$10)`,
      [
        n.id,
        n.owner_id,
        n.title,
        n.description,
        n.category,
        n.specs,
        n.preferred_safe_point,
        n.quantity_needed,
        n.created_at,
        n.expires_at,
      ],
    );
  }
  async insertOffer(o: NeedOffer): Promise<void> {
    await this.tx.query(
      `INSERT INTO need_offers(id,need_id,seller_id,quantity_offered,condition,specs,operational_checklist,unit_price_tl,is_solidarity_donation,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        o.id,
        o.need_id,
        o.seller_id,
        o.quantity_offered,
        o.condition,
        o.specs,
        o.operational_checklist,
        o.unit_price_tl,
        o.is_solidarity_donation,
        o.created_at,
      ],
    );
  }
  async findOffer(need: string, id: string, lock = false) {
    return (
      await this.tx.query<NeedOffer>(
        `SELECT * FROM need_offers WHERE id=$1 AND need_id=$2 ${lock ? 'FOR UPDATE' : ''}`,
        [id, need],
      )
    ).rows[0];
  }
  async findCommitment(offer: string) {
    return (
      await this.tx.query<NeedCommitment>('SELECT * FROM need_commitments WHERE offer_id=$1', [
        offer,
      ])
    ).rows[0];
  }
  async findCommitmentByEscrow(escrow: string) {
    return (
      await this.tx.query<NeedCommitment>('SELECT * FROM need_commitments WHERE escrow_id=$1', [
        escrow,
      ])
    ).rows[0];
  }
  async commit(n: Need, o: NeedOffer, c: NeedCommitment): Promise<void> {
    await this.updateNeed(n);
    await this.tx.query("UPDATE need_offers SET status='ACCEPTED' WHERE id=$1", [o.id]);
    await this.tx.query(
      'INSERT INTO need_commitments(escrow_id,need_id,offer_id,quantity,status,created_at) VALUES($1,$2,$3,$4,$5,$6)',
      [c.escrow_id, c.need_id, c.offer_id, c.quantity, c.status, c.created_at],
    );
  }
  private async updateNeed(n: Need): Promise<void> {
    await this.tx.query(
      'UPDATE needs SET quantity_pending=$2,quantity_committed=$3,quantity_received=$4,status=$5 WHERE id=$1',
      [n.id, n.quantity_pending, n.quantity_committed, n.quantity_received, n.status],
    );
  }
  async settle(n: Need, o: NeedOffer, c: NeedCommitment): Promise<void> {
    await this.updateNeed(n);
    await this.tx.query('UPDATE need_offers SET status=$2 WHERE id=$1', [o.id, o.status]);
    await this.tx.query('UPDATE need_commitments SET status=$2 WHERE escrow_id=$1', [
      c.escrow_id,
      c.status,
    ]);
  }
  async listOffers(need: string) {
    return (
      await this.tx.query<NeedOffer>(
        'SELECT * FROM need_offers WHERE need_id=$1 ORDER BY created_at,id',
        [need],
      )
    ).rows;
  }
}
