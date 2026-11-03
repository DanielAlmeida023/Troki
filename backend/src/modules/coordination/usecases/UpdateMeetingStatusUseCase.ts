import { z } from "zod";
import { IMeetingRepository } from "../repositories/IMeetingRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import { PredefinedMeetingStatus } from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export const UpdateMeetingStatusSchema = z.object({
  meetingId: z.string().uuid(),
  userId: z.string().uuid(),
  status: z.nativeEnum(PredefinedMeetingStatus),
});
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
    meeting.updateStatus(role, dto.status);

    await this.meetingRepo.save(meeting);

    return {
      meetingId: meeting.id,
      newStatus: dto.status,
      updatedAt: meeting.updatedAt,
    };
  }
}
