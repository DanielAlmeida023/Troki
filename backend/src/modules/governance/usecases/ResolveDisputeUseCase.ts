import crypto from "node:crypto";
import { z } from "zod";
import { IGovernanceRepository } from "../repositories/IGovernanceRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { IFifoQueueRepository } from "../../escrow/repositories/IFifoQueueRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { DisputeStatus } from "../domain/DisputeReport.js";
import { AuditLog } from "../domain/AuditLog.js";
import { EscrowStatus, IItemStockReaderContract } from "../../../shared/contracts/exchange-contracts.js";
import { EntityNotFoundException, InvalidOperationException } from "../../../shared/contracts/error-contracts.js";
import type { INeedSettlementPort } from "../../../core/integration-adapters.js";
import { promoteNextInFifoQueue } from "../../escrow/usecases/FifoQueuePromoter.js";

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
    private walletService: TrokilinesLedgerService,
    private itemStockReader?: IItemStockReaderContract,
    private needSettlement?: INeedSettlementPort,
    private fifoRepo?: IFifoQueueRepository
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

    let nextEscrowStatus: EscrowStatus;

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
      await this.walletService.applyCompensation(
        report.reporterUserId,
        5,
        escrow.id
      );
      await this.govRepo.recordInfraction(
        report.reportedUserId,
        `Sanción por resolución de disputa #${report.id} en custodia #${escrow.id}`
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
      // RESOLVED_DISMISSED: release locked funds back to buyer and close escrow cleanly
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
    }

    // Restore item stock and promote FIFO queue on cancellation
    if (escrow.itemId && this.itemStockReader) {
      await this.itemStockReader.restoreStockOnCancellation(
        escrow.itemId,
        escrow.quantityCommitted
      );
      await promoteNextInFifoQueue({
        itemId: escrow.itemId,
        sellerId: escrow.sellerId,
        unitPriceTL: escrow.unitPriceTL,
        isSolidarityDonation: escrow.isSolidarityDonation,
        fifoRepo: this.fifoRepo,
        escrowRepo: this.escrowRepo,
        walletService: this.walletService,
        itemStockReader: this.itemStockReader,
      });
    }

    // Settle need commitment as CANCELLED if originated from a Need offer
    if (escrow.needId && this.needSettlement) {
      await this.needSettlement.settleNeedEscrow(escrow.id, "CANCELLED");
    }

    // Record audit log for moderator action (RF-GOV-006)
    await this.govRepo.saveAuditLog(
      new AuditLog({
        id: crypto.randomUUID(),
        action: "DISPUTE_RESOLVED",
        targetId: report.id,
        performedBy: dto.adminUserId,
        details: {
          escrowId: escrow.id,
          resolution: dto.resolution,
          notes: dto.notes,
        },
        timestamp: new Date().toISOString(),
      })
    );

    return {
      reportId: report.id,
      newReportStatus: report.status,
      newEscrowStatus: nextEscrowStatus,
      message: `Disputa resuelta como ${dto.resolution}.`,
    };
  }
}
