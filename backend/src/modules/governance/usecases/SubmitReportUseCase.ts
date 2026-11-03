import crypto from "node:crypto";
import { z } from "zod";
import { IGovernanceRepository } from "../repositories/IGovernanceRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { DisputeReport, DisputeCategory } from "../domain/DisputeReport.js";
import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";
import { EntityNotFoundException, InvalidOperationException } from "../../../shared/contracts/error-contracts.js";

export const SubmitReportSchema = z.object({
  escrowId: z.string().uuid(),
  reporterUserId: z.string().uuid(),
  category: z.enum([
    "GHOSTING",
    "DEFECTIVE_ITEM",
    "INAPPROPRIATE_BEHAVIOR",
    "SAFE_POINT_BREACH",
  ]),
  description: z.string().min(10).max(1000),
});
export type SubmitReportDTO = z.infer<typeof SubmitReportSchema>;

export class SubmitReportUseCase {
  constructor(
    private govRepo: IGovernanceRepository,
    private escrowRepo: IEscrowRepository
  ) {}

  public async execute(dto: SubmitReportDTO): Promise<{
    reportId: string;
    escrowStatus: EscrowStatus;
    message: string;
  }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    if (escrow.buyerId !== dto.reporterUserId && escrow.sellerId !== dto.reporterUserId) {
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_REPORT",
        "Solo los involucrados en el intercambio pueden reportar una incidencia."
      );
    }

    const reportedUserId =
      dto.reporterUserId === escrow.buyerId ? escrow.sellerId : escrow.buyerId;

    const report = new DisputeReport({
      id: crypto.randomUUID(),
      escrowId: dto.escrowId,
      reporterUserId: dto.reporterUserId,
      reportedUserId,
      category: dto.category as DisputeCategory,
      description: dto.description,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    });

    await this.govRepo.saveReport(report);

    // If escrow is not yet completed, flag as DISPUTED
    if (escrow.getStatus() !== EscrowStatus.COMPLETED) {
      escrow.updateStatus(EscrowStatus.DISPUTED);
      await this.escrowRepo.save(escrow);
    }

    return {
      reportId: report.id,
      escrowStatus: escrow.getStatus(),
      message: "Reporte registrado y en cola para revisión del equipo de moderación.",
    };
  }
}
