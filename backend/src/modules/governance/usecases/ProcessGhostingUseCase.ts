import crypto from "node:crypto";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { IMeetingRepository } from "../../coordination/repositories/IMeetingRepository.js";
import { TrokilinesLedgerService } from "../../wallet/usecases/WalletOperationsUseCase.js";
import { IGovernanceRepository } from "../repositories/IGovernanceRepository.js";
import { AuditLog } from "../domain/AuditLog.js";
import { EscrowStatus, PredefinedMeetingStatus } from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export interface GhostingResult {
  escrowId: string;
  infractorUserId: string;
  victimUserId: string;
  penaltyAppliedTL: number;
  compensationAwardedTL: number;
  infractionsTotal: number;
  newStatus: EscrowStatus;
}

export class ProcessGhostingUseCase {
  constructor(
    private escrowRepo: IEscrowRepository,
    private meetingRepo: IMeetingRepository,
    private walletService: TrokilinesLedgerService,
    private govRepo: IGovernanceRepository
  ) {}

  public async execute(escrowId: string, referenceTime = new Date()): Promise<GhostingResult> {
    const escrow = await this.escrowRepo.findById(escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", escrowId);
    }

    if (!escrow.meetingId) {
      throw new InvalidOperationException(
        "ERR_NO_MEETING_COORDINATED",
        "No existe reunión agendada para este contrato de custodia."
      );
    }

    const meeting = await this.meetingRepo.findById(escrow.meetingId);
    if (!meeting) {
      throw new EntityNotFoundException("Coordinación de encuentro", escrow.meetingId);
    }

    // Check 15-minute tolerance window
    const scheduledTime = new Date(meeting.scheduledAt).getTime();
    const toleranceLimit = scheduledTime + 15 * 60 * 1000;

    if (referenceTime.getTime() < toleranceLimit) {
      throw new InvalidOperationException(
        "ERR_TOLERANCE_WINDOW_ACTIVE",
        "Aún no ha transcurrido la ventana de tolerancia de 15 minutos posterior a la hora pactada."
      );
    }

    // Determine who checked in and who ghosted
    const currentStatus = escrow.getStatus();
    if (currentStatus !== EscrowStatus.CHECKED_IN_ONE && currentStatus !== EscrowStatus.MEETING_SCHEDULED) {
      throw new InvalidOperationException(
        "ERR_INVALID_GHOSTING_STATE",
        `El estado actual ${currentStatus} no califica para evaluación automática de inasistencia/ghosting.`
      );
    }

    let infractorUserId: string;
    let victimUserId: string;

    if (meeting.buyerStatus === PredefinedMeetingStatus.STATUS_AT_TOTEM) {
      victimUserId = escrow.buyerId;
      infractorUserId = escrow.sellerId;
    } else if (meeting.sellerStatus === PredefinedMeetingStatus.STATUS_AT_TOTEM) {
      victimUserId = escrow.sellerId;
      infractorUserId = escrow.buyerId;
    } else {
      // Default fallback when CHECKED_IN_ONE was triggered
      victimUserId = escrow.buyerId;
      infractorUserId = escrow.sellerId;
    }

    // Apply -15 TL fine to infractor
    await this.walletService.applyPenalty(
      infractorUserId,
      15,
      "GHOSTING_FINE",
      escrow.id
    );

    // Apply +5 TL compensation to victim
    await this.walletService.applyCompensation(
      victimUserId,
      5,
      escrow.id
    );

    // 100% refund to buyer if funds were locked
    if (escrow.totalAmountTL > 0) {
      await this.walletService.unlockEscrowFunds(
        escrow.buyerId,
        escrow.id,
        escrow.totalAmountTL
      );
    }

    // Record infraction count
    const infractionsTotal = await this.govRepo.recordInfraction(
      infractorUserId,
      `Inasistencia (ghosting) en encuentro #${escrow.id}`
    );

    // Transition status to CANCELLED_NO_SHOW
    escrow.updateStatus(EscrowStatus.CANCELLED_NO_SHOW);
    await this.escrowRepo.save(escrow);

    // Record audit log
    const audit = new AuditLog({
      id: crypto.randomUUID(),
      action: "GHOSTING_PENALTY_APPLIED",
      targetId: escrow.id,
      performedBy: "SYSTEM_GOVERNANCE_ENGINE",
      details: {
        infractorUserId,
        victimUserId,
        fineTL: 15,
        compensationTL: 5,
        infractionsTotal,
      },
      timestamp: new Date().toISOString(),
    });
    await this.govRepo.saveAuditLog(audit);

    return {
      escrowId: escrow.id,
      infractorUserId,
      victimUserId,
      penaltyAppliedTL: 15,
      compensationAwardedTL: 5,
      infractionsTotal,
      newStatus: EscrowStatus.CANCELLED_NO_SHOW,
    };
  }
}
