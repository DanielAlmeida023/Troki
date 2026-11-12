import type { IUnitOfWork, SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IGovernanceRepository } from './IGovernanceRepository.js';
import {
  DisputeReport,
  type DisputeCategory,
  type DisputeStatus,
} from '../domain/DisputeReport.js';
import { AuditLog } from '../domain/AuditLog.js';

export type DbExecutor = SqlClient | IUnitOfWork;

function withTx<T>(db: DbExecutor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
  if ('query' in db) return work(db);
  return db.run({ system: true }, work);
}

interface DisputeReportRow {
  id: string;
  escrow_id: string;
  reporter_user_id: string;
  reported_user_id: string;
  category: string;
  description: string;
  status: string;
  resolution_notes: string | null;
  resolved_at: string | Date | null;
  created_at: string | Date;
}

export class PostgresGovernanceRepository implements IGovernanceRepository {
  constructor(private readonly db: DbExecutor) {}

  public async saveReport(report: DisputeReport): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO dispute_reports (
          id, escrow_id, reporter_user_id, reported_user_id,
          category, description, status, resolution_notes, resolved_at, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO UPDATE
        SET status = EXCLUDED.status,
            resolution_notes = EXCLUDED.resolution_notes,
            resolved_at = EXCLUDED.resolved_at`,
        [
          report.id,
          report.escrowId,
          report.reporterUserId,
          report.reportedUserId,
          report.category,
          report.description,
          report.status,
          report.resolutionNotes ?? null,
          report.resolvedAt ?? null,
          report.createdAt,
        ],
      );
    });
  }

  public async findReportById(id: string): Promise<DisputeReport | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<DisputeReportRow>(
        `SELECT id, escrow_id, reporter_user_id, reported_user_id,
                category, description, status, resolution_notes, resolved_at, created_at
         FROM dispute_reports
         WHERE id = $1`,
        [id],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapReportToDomain(res.rows[0]);
    });
  }

  public async listPendingReports(): Promise<DisputeReport[]> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<DisputeReportRow>(
        `SELECT id, escrow_id, reporter_user_id, reported_user_id,
                category, description, status, resolution_notes, resolved_at, created_at
         FROM dispute_reports
         WHERE status = 'PENDING'
         ORDER BY created_at ASC`,
      );
      return res.rows.map((r) => this.mapReportToDomain(r));
    });
  }

  public async saveAuditLog(log: AuditLog): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO audit_logs (id, action, target_id, performed_by, details, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          log.id,
          log.action,
          log.targetId,
          log.performedBy,
          JSON.stringify(log.details),
          log.timestamp,
        ],
      );
    });
  }

  public async getInfractionsCount(userId: string): Promise<number> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<{ infraction_count: number }>(
        'SELECT infraction_count FROM user_infractions WHERE user_id = $1',
        [userId],
      );
      return res.rows[0]?.infraction_count ?? 0;
    });
  }

  public async recordInfraction(userId: string): Promise<number> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<{ infraction_count: number }>(
        `INSERT INTO user_infractions (user_id, infraction_count, is_suspended, updated_at)
         VALUES ($1, 1, false, now())
         ON CONFLICT (user_id) DO UPDATE
         SET infraction_count = user_infractions.infraction_count + 1,
             is_suspended = (user_infractions.infraction_count + 1 >= 3),
             updated_at = now()
         RETURNING infraction_count`,
        [userId],
      );
      return res.rows[0]?.infraction_count ?? 1;
    });
  }

  private mapReportToDomain(row: DisputeReportRow): DisputeReport {
    const toIso = (val: string | Date | null): string | undefined => {
      if (!val) return undefined;
      return val instanceof Date ? val.toISOString() : String(val);
    };

    return new DisputeReport({
      id: row.id,
      escrowId: row.escrow_id,
      reporterUserId: row.reporter_user_id,
      reportedUserId: row.reported_user_id,
      category: row.category as DisputeCategory,
      description: row.description,
      status: row.status as DisputeStatus,
      resolutionNotes: row.resolution_notes ?? undefined,
      resolvedAt: toIso(row.resolved_at),
      createdAt: toIso(row.created_at)!,
    });
  }
}
