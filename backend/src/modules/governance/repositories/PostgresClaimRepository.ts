import type { IUnitOfWork, SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IClaimRepository, ClaimRecord, CreateClaimInput } from './IClaimRepository.js';

export type DbExecutor = SqlClient | IUnitOfWork;

function withTx<T>(db: DbExecutor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
  if ('query' in db) return work(db);
  return db.run({ system: true }, work);
}

interface ClaimRow {
  id: string;
  claim_code: string;
  user_id: string | null;
  claimant_name: string;
  student_code: string;
  email: string;
  claim_type: 'RECLAMO' | 'QUEJA';
  details: string;
  request: string | null;
  status: 'PENDING' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
  resolution_notes: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

function mapRow(r: ClaimRow): ClaimRecord {
  return {
    id: r.id,
    claimCode: r.claim_code,
    userId: r.user_id,
    claimantName: r.claimant_name,
    studentCode: r.student_code,
    email: r.email,
    claimType: r.claim_type,
    details: r.details,
    request: r.request,
    status: r.status,
    resolutionNotes: r.resolution_notes,
    createdAt: new Date(r.created_at),
    updatedAt: new Date(r.updated_at),
  };
}

export class PostgresClaimRepository implements IClaimRepository {
  constructor(private readonly db: DbExecutor) {}

  public async create(input: CreateClaimInput): Promise<ClaimRecord> {
    return await withTx(this.db, async (tx) => {
      const res = await tx.query<ClaimRow>(
        `INSERT INTO public.claims (
          user_id, claimant_name, student_code, email, claim_type, details, request
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, claim_code, user_id, claimant_name, student_code, email,
                  claim_type, details, request, status, resolution_notes,
                  created_at, updated_at`,
        [
          input.userId ?? null,
          input.claimantName,
          input.studentCode,
          input.email,
          input.claimType,
          input.details,
          input.request ?? null,
        ],
      );
      return mapRow(res.rows[0]!);
    });
  }

  public async findByCode(claimCode: string): Promise<ClaimRecord | null> {
    return await withTx(this.db, async (tx) => {
      const res = await tx.query<ClaimRow>(
        `SELECT id, claim_code, user_id, claimant_name, student_code, email,
                claim_type, details, request, status, resolution_notes,
                created_at, updated_at
         FROM public.claims WHERE claim_code = $1`,
        [claimCode],
      );
      return res.rows[0] ? mapRow(res.rows[0]) : null;
    });
  }

  public async listPending(): Promise<ClaimRecord[]> {
    return await withTx(this.db, async (tx) => {
      const res = await tx.query<ClaimRow>(
        `SELECT id, claim_code, user_id, claimant_name, student_code, email,
                claim_type, details, request, status, resolution_notes,
                created_at, updated_at
         FROM public.claims WHERE status = 'PENDING' ORDER BY created_at DESC`,
      );
      return res.rows.map(mapRow);
    });
  }

  public async listByUser(userId: string): Promise<ClaimRecord[]> {
    return await withTx(this.db, async (tx) => {
      const res = await tx.query<ClaimRow>(
        `SELECT id, claim_code, user_id, claimant_name, student_code, email,
                claim_type, details, request, status, resolution_notes,
                created_at, updated_at
         FROM public.claims WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId],
      );
      return res.rows.map(mapRow);
    });
  }
}
