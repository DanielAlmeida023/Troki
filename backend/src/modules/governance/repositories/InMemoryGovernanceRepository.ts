import { IGovernanceRepository } from "./IGovernanceRepository.js";
import { DisputeReport } from "../domain/DisputeReport.js";
import { AuditLog } from "../domain/AuditLog.js";

export class InMemoryGovernanceRepository implements IGovernanceRepository {
  private reports = new Map<string, DisputeReport>();
  private auditLogs: AuditLog[] = [];
  private userInfractions = new Map<string, number>();

  public async saveReport(report: DisputeReport): Promise<void> {
    this.reports.set(report.id, report);
  }

  public async findReportById(id: string): Promise<DisputeReport | null> {
    return this.reports.get(id) ?? null;
  }

  public async listPendingReports(): Promise<DisputeReport[]> {
    return Array.from(this.reports.values()).filter((r) => r.status === "PENDING");
  }

  public async saveAuditLog(log: AuditLog): Promise<void> {
    this.auditLogs.push(log);
  }

  public async getInfractionsCount(userId: string): Promise<number> {
    return this.userInfractions.get(userId) ?? 0;
  }

  public async recordInfraction(userId: string): Promise<number> {
    const current = this.userInfractions.get(userId) ?? 0;
    const updated = current + 1;
    this.userInfractions.set(userId, updated);
    return updated;
  }

  public clear(): void {
    this.reports.clear();
    this.auditLogs = [];
    this.userInfractions.clear();
  }
}
