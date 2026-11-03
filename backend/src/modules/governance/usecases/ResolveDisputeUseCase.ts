import { z } from "zod";
import { IGovernanceRepository } from "../repositories/IGovernanceRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { DisputeStatus } from "../domain/DisputeReport.js";
import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";
import { EntityNotFoundException, InvalidOperationException } from "../../../shared/contracts/error-contracts.js";

export const ResolveDisputeSchema = z.object({
  reportId: z.string().uuid(),
  adminUserId: z.string().uuid(),
  resolution: z.enum(["RESOLVED_REFUND", "RESOLVED_DISMISSED", "RESOLVED_SANCTIONED"]),
  notes: z.string().min(5),
});
export type ResolveDisputeDTO = z.infer<typeof ResolveDisputeSchema>;

export class ResolveDisputeUseCase {
  constructor(
    private govRepo: IGovernanceRepository,
    private escrowRepo: IEscrowRepository,
    private walletService: TrokilinesLedgerService
  ) {}

  public async execute(dto: ResolveDisputeDTO): Promise<{
    reportId: string;
    newReportStatus: DisputeStatus;
    newEscrowStatus: EscrowStatus;
    message: string;
  }> {
    const report = await this.govRepo.findReportById(dto.reportId);
    if (!report) {
      throw new EntityNotFoundException("Reporte de disputa", dto.reportId);
    }

    const escrow = await this.escrowRepo.findById(report.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", report.escrowId);
    }

    if (report.status !== "PENDING") {
      throw new InvalidOperationException(
        "ERR_REPORT_ALREADY_RESOLVED",
        "Este reporte ya ha sido resuelto previamente."
      );
    }

    report.resolve(dto.resolution as DisputeStatus, dto.notes);
    await this.govRepo.saveReport(report);

    let nextEscrowStatus = escrow.getStatus();

    if (dto.resolution === "RESOLVED_REFUND") {
      if (escrow.totalAmountTL > 0) {
        await this.walletService.unlockEscrowFunds(
          escrow.buyerId,
          escrow.id,
          escrow.totalAmountTL
        );
      }
      nextEscrowStatus = EscrowStatus.CANCELLED_FREE;
      escrow.updateStatus(nextEscrowStatus);
      await this.escrowRepo.save(escrow);
    } else if (dto.resolution === "RESOLVED_SANCTIONED") {
      await this.walletService.applyPenalty(
        report.reportedUserId,
        15,
        "GHOSTING_FINE",
        escrow.id
      );
      if (escrow.totalAmountTL > 0) {
        await this.walletService.unlockEscrowFunds(
          escrow.buyerId,
          escrow.id,
          escrow.totalAmountTL
        );
      }
      nextEscrowStatus = EscrowStatus.CANCELLED_FREE;
      escrow.updateStatus(nextEscrowStatus);
      await this.escrowRepo.save(escrow);
    } else {
      // DISMISSED
      nextEscrowStatus = EscrowStatus.CANCELLED_FREE;
      escrow.updateStatus(nextEscrowStatus);
      await this.escrowRepo.save(escrow);
    }

    return {
      reportId: report.id,
      newReportStatus: report.status,
      newEscrowStatus: nextEscrowStatus,
      message: `Disputa resuelta como ${dto.resolution}.`,
    };
  }
}
