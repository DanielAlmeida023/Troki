import { DisputeReport } from "../domain/DisputeReport.js";
import { AuditLog } from "../domain/AuditLog.js";

export interface IGovernanceRepository {
  saveReport(report: DisputeReport): Promise<void>;
  findReportById(id: string): Promise<DisputeReport | null>;
  listPendingReports(): Promise<DisputeReport[]>;
  saveAuditLog(log: AuditLog): Promise<void>;
  getInfractionsCount(userId: string): Promise<number>;
  recordInfraction(userId: string, reason: string): Promise<number>;
}
