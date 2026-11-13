import type { IUnitOfWork, SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IMeetingRepository, ISafePointRepository } from './IMeetingRepository.js';
import { MeetingSchedule, type AttireDTO } from '../domain/MeetingSchedule.js';
import { SafePoint, PUCP_SAFE_POINTS, SAFE_POINT_ALIASES } from '../domain/SafePoint.js';

/** Resolves official metadata for both canonical codes (SP-CIA-LOBBY) and legacy aliases (CIA). */
function officialSafePoint(code: string): SafePoint | undefined {
  const canonical = SAFE_POINT_ALIASES[code] ?? code;
  return PUCP_SAFE_POINTS.find((p) => p.id === canonical || p.id === code);
}
import { PredefinedMeetingStatus } from '../../../shared/contracts/exchange-contracts.js';

export type DbExecutor = SqlClient | IUnitOfWork;

function withTx<T>(db: DbExecutor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
  if ('query' in db) return work(db);
  return db.run({ system: true }, work);
}

interface MeetingRow {
  id: string;
  escrow_id: string;
  safe_point_id: string;
  scheduled_at: string | Date;
  proposer_id: string;
  buyer_attire: AttireDTO | null;
  seller_attire: AttireDTO | null;
  buyer_status: string;
  seller_status: string;
  is_confirmed: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

const MEETING_COLUMNS = `
  id, escrow_id, safe_point_id, scheduled_at, proposer_id,
  buyer_attire, seller_attire, buyer_status, seller_status,
  is_confirmed, created_at, updated_at
`;

export class PostgresMeetingRepository implements IMeetingRepository {
  constructor(private readonly db: DbExecutor) {}

  public async findById(id: string): Promise<MeetingSchedule | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<MeetingRow>(
        `SELECT ${MEETING_COLUMNS} FROM meetings WHERE id = $1`,
        [id],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async findByEscrowId(escrowId: string): Promise<MeetingSchedule | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<MeetingRow>(
        `SELECT ${MEETING_COLUMNS} FROM meetings WHERE escrow_id = $1`,
        [escrowId],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async create(meeting: MeetingSchedule): Promise<void> {
    await this.save(meeting);
  }

  public async save(meeting: MeetingSchedule): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO meetings (
          id, escrow_id, safe_point_id, scheduled_at, proposer_id,
          buyer_attire, seller_attire, buyer_status, seller_status,
          is_confirmed, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (id) DO UPDATE SET
          safe_point_id = EXCLUDED.safe_point_id,
          scheduled_at = EXCLUDED.scheduled_at,
          buyer_attire = EXCLUDED.buyer_attire,
          seller_attire = EXCLUDED.seller_attire,
          buyer_status = EXCLUDED.buyer_status,
          seller_status = EXCLUDED.seller_status,
          is_confirmed = EXCLUDED.is_confirmed,
          updated_at = now()`,
        [
          meeting.id,
          meeting.escrowId,
          meeting.safePointId,
          meeting.scheduledAt,
          meeting.proposerId,
          meeting.buyerAttire ? JSON.stringify(meeting.buyerAttire) : null,
          meeting.sellerAttire ? JSON.stringify(meeting.sellerAttire) : null,
          meeting.buyerStatus,
          meeting.sellerStatus,
          meeting.isConfirmed,
          meeting.createdAt,
          meeting.updatedAt,
        ],
      );
    });
  }

  private mapToDomain(row: MeetingRow): MeetingSchedule {
    const toIso = (val: string | Date): string =>
      val instanceof Date ? val.toISOString() : String(val);

    return new MeetingSchedule({
      id: row.id,
      escrowId: row.escrow_id,
      safePointId: row.safe_point_id,
      scheduledAt: toIso(row.scheduled_at),
      proposerId: row.proposer_id,
      buyerAttire: row.buyer_attire ?? undefined,
      sellerAttire: row.seller_attire ?? undefined,
      buyerStatus: row.buyer_status as PredefinedMeetingStatus,
      sellerStatus: row.seller_status as PredefinedMeetingStatus,
      isConfirmed: row.is_confirmed,
      createdAt: toIso(row.created_at),
      updatedAt: toIso(row.updated_at),
    });
  }
}

export class PostgresSafePointRepository implements ISafePointRepository {
  constructor(private readonly db: DbExecutor) {}

  public async getAll(): Promise<SafePoint[]> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<{
        code: string;
        label: string;
      }>('SELECT code, label FROM safe_points ORDER BY code');

      return res.rows.map((r) => {
        const metadata = officialSafePoint(r.code);
        return {
          id: r.code,
          name: metadata?.name || r.label,
          zone: metadata?.zone || r.label,
          latitude: metadata?.latitude ?? -12.0694,
          longitude: metadata?.longitude ?? -77.0801,
          totemQrStaticSecret: metadata?.totemQrStaticSecret || `TOTEM_SECRET_${r.code}`,
        };
      });
    });
  }

  public async findById(id: string): Promise<SafePoint | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<{
        code: string;
        label: string;
      }>(
        'SELECT code, label FROM safe_points WHERE code = $1',
        [id],
      );
      const r = res.rows[0];
      if (!r) return null;
      const metadata = officialSafePoint(r.code);
      return {
        id: r.code,
        name: metadata?.name || r.label,
        zone: metadata?.zone || r.label,
        latitude: metadata?.latitude ?? -12.0694,
        longitude: metadata?.longitude ?? -77.0801,
        totemQrStaticSecret: metadata?.totemQrStaticSecret || `TOTEM_SECRET_${r.code}`,
      };
    });
  }
}
