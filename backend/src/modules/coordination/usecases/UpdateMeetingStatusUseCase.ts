import { z } from "zod";
import { IMeetingRepository } from "../repositories/IMeetingRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { PredefinedMeetingStatus } from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export const UpdateMeetingStatusSchema = z
  .object({
    meetingId: z.string().uuid(),
    userId: z.string().uuid(),
    status: z.nativeEnum(PredefinedMeetingStatus).optional(),
    attire: z
      .object({
        color: z.string(),
        upper: z.string(),
      })
      .optional(),
    attireColor: z.string().optional(),
    attireUpper: z.string().optional(),
  })
  .refine(
    (v) => Boolean(v.status || v.attire || (v.attireColor && v.attireUpper)),
    { message: "Debe especificar un estado o vestimenta predefinida" },
  );
export type UpdateMeetingStatusDTO = z.infer<typeof UpdateMeetingStatusSchema>;

export class UpdateMeetingStatusUseCase {
  constructor(
    private meetingRepo: IMeetingRepository,
    private escrowRepo: IEscrowRepository
  ) {}

  public async execute(dto: UpdateMeetingStatusDTO): Promise<{
    meetingId: string;
    newStatus: PredefinedMeetingStatus;
    updatedAt: string;
  }> {
    const meeting = await this.meetingRepo.findById(dto.meetingId);
    if (!meeting) {
      throw new EntityNotFoundException("Coordinación de encuentro", dto.meetingId);
    }

    const escrow = await this.escrowRepo.findById(meeting.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", meeting.escrowId);
    }

    if (escrow.buyerId !== dto.userId && escrow.sellerId !== dto.userId) {
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_COORDINATION",
        "Solo los participantes pueden actualizar su estado de encuentro."
      );
    }

    const role = dto.userId === escrow.buyerId ? "BUYER" : "SELLER";
    if (dto.status) {
      meeting.updateStatus(role, dto.status);
    }
    const nextAttire =
      dto.attire ??
      (dto.attireColor && dto.attireUpper
        ? { color: dto.attireColor, upper: dto.attireUpper }
        : undefined);
    if (nextAttire) {
      meeting.setAttire(role, nextAttire as never);
    }

    await this.meetingRepo.save(meeting);

    return {
      meetingId: meeting.id,
      newStatus: dto.status ?? (role === "BUYER" ? meeting.buyerStatus : meeting.sellerStatus),
      updatedAt: meeting.updatedAt,
    };
  }
}
