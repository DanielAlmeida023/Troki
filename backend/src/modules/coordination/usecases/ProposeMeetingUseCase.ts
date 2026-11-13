import crypto from "node:crypto";
import { z } from "zod";
import { IMeetingRepository, ISafePointRepository } from "../repositories/IMeetingRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { MeetingSchedule } from "../domain/MeetingSchedule.js";
import {
  AttireColorEnum,
  AttireUpperEnum,
  EscrowStatus,
  PredefinedMeetingStatus,
} from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export const ProposeMeetingSchema = z
  .object({
    escrowId: z.string().uuid(),
    userId: z.string().uuid(),
    safePointId: z.string().min(1),
    scheduledAt: z.string().optional(),
    proposedDatetime: z.string().optional(),
    attireUpper: z.string().optional(),
    attireColor: z.string().optional(),
    attire: z
      .object({
        color: z.nativeEnum(AttireColorEnum).optional(),
        upper: z.nativeEnum(AttireUpperEnum).optional(),
      })
      .optional(),
  })
  .transform((data) => {
    const rawDate = data.scheduledAt || data.proposedDatetime;
    const scheduled =
      rawDate && !isNaN(Date.parse(rawDate))
        ? new Date(rawDate).toISOString()
        : new Date(Date.now() + 2 * 3600000).toISOString();

    const colorStr = (data.attire?.color || data.attireColor || 'AZUL').toUpperCase() as AttireColorEnum;
    const upperStr = (data.attire?.upper || data.attireUpper || 'POLO').toUpperCase() as AttireUpperEnum;

    return {
      escrowId: data.escrowId,
      userId: data.userId,
      safePointId: data.safePointId,
      scheduledAt: scheduled,
      attire: {
        color: Object.values(AttireColorEnum).includes(colorStr) ? colorStr : AttireColorEnum.AZUL,
        upper: Object.values(AttireUpperEnum).includes(upperStr) ? upperStr : AttireUpperEnum.POLO,
      },
    };
  });
export type ProposeMeetingDTO = z.infer<typeof ProposeMeetingSchema>;

export class ProposeMeetingUseCase {
  constructor(
    private meetingRepo: IMeetingRepository,
    private safePointRepo: ISafePointRepository,
    private escrowRepo: IEscrowRepository
  ) {}

  public async execute(dto: ProposeMeetingDTO): Promise<{
    meetingId: string;
    safePointName: string;
    scheduledAt: string;
    message: string;
  }> {
    const escrow = await this.escrowRepo.findById(dto.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", dto.escrowId);
    }

    const currentStatus = escrow.getStatus();
    if (
      currentStatus !== EscrowStatus.LOCKED_72H &&
      currentStatus !== EscrowStatus.MEETING_SCHEDULED
    ) {
      throw new InvalidOperationException(
        "ERR_ESCROW_CLOSED",
        `No se puede coordinar un encuentro en el estado actual del contrato: ${currentStatus}.`
      );
    }

    if (escrow.buyerId !== dto.userId && escrow.sellerId !== dto.userId) {
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_COORDINATION",
        "Solo las partes del intercambio pueden proponer la coordinación del encuentro."
      );
    }

    const safePoint = await this.safePointRepo.findById(dto.safePointId);
    if (!safePoint) {
      throw new EntityNotFoundException("Punto Seguro PUCP", dto.safePointId);
    }

    const scheduledDate = new Date(dto.scheduledAt);
    if (scheduledDate.getTime() <= Date.now()) {
      throw new InvalidOperationException(
        "ERR_INVALID_SCHEDULE_TIME",
        "El horario del encuentro debe ser posterior al momento actual."
      );
    }

    const role = dto.userId === escrow.buyerId ? "BUYER" : "SELLER";
    let meeting = await this.meetingRepo.findByEscrowId(dto.escrowId);

    const now = new Date().toISOString();
    if (!meeting) {
      meeting = new MeetingSchedule({
        id: crypto.randomUUID(),
        escrowId: dto.escrowId,
        safePointId: dto.safePointId,
        scheduledAt: dto.scheduledAt,
        proposerId: dto.userId,
        buyerStatus: PredefinedMeetingStatus.INITIAL,
        sellerStatus: PredefinedMeetingStatus.INITIAL,
        isConfirmed: false,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      meeting.safePointId = dto.safePointId;
      meeting.scheduledAt = dto.scheduledAt;
      meeting.isConfirmed = false;
    }

    meeting.setAttire(role, dto.attire);

    await this.meetingRepo.save(meeting);

    return {
      meetingId: meeting.id,
      safePointName: safePoint.name,
      scheduledAt: meeting.scheduledAt,
      message: "Propuesta de encuentro enviada a la contraparte para confirmación.",
    };
  }
}
