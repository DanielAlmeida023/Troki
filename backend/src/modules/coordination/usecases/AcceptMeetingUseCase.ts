import { z } from "zod";
import { IMeetingRepository, ISafePointRepository } from "../repositories/IMeetingRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import {
  AttireColorEnum,
  AttireUpperEnum,
  EscrowStatus,
} from "../../../shared/contracts/exchange-contracts.js";
import {
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export const AcceptMeetingSchema = z.object({
  meetingId: z.string().uuid(),
  userId: z.string().uuid(),
  attire: z.object({
    color: z.nativeEnum(AttireColorEnum),
    upper: z.nativeEnum(AttireUpperEnum),
  }),
});
export type AcceptMeetingDTO = z.infer<typeof AcceptMeetingSchema>;

export class AcceptMeetingUseCase {
  constructor(
    private meetingRepo: IMeetingRepository,
    private safePointRepo: ISafePointRepository,
    private escrowRepo: IEscrowRepository
  ) {}

  public async execute(dto: AcceptMeetingDTO): Promise<{
    meetingId: string;
    safePointName: string;
    scheduledAt: string;
    status: EscrowStatus;
    message: string;
  }> {
    const meeting = await this.meetingRepo.findById(dto.meetingId);
    if (!meeting) {
      throw new EntityNotFoundException("Coordinación de encuentro", dto.meetingId);
    }

    const escrow = await this.escrowRepo.findById(meeting.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", meeting.escrowId);
    }

    if (meeting.proposerId === dto.userId) {
      throw new InvalidOperationException(
        "ERR_PROPOSER_CANNOT_ACCEPT_OWN",
        "No puedes aceptar tu propia propuesta. Espera la confirmación de la contraparte."
      );
    }

    if (escrow.buyerId !== dto.userId && escrow.sellerId !== dto.userId) {
      throw new InvalidOperationException(
        "ERR_UNAUTHORIZED_COORDINATION",
        "Solo la contraparte del intercambio puede confirmar el encuentro."
      );
    }

    const role = dto.userId === escrow.buyerId ? "BUYER" : "SELLER";
    meeting.setAttire(role, dto.attire);
    meeting.confirm();

    escrow.meetingId = meeting.id;
    escrow.updateStatus(EscrowStatus.MEETING_SCHEDULED);

    await this.meetingRepo.save(meeting);
    await this.escrowRepo.save(escrow);

    const safePoint = await this.safePointRepo.findById(meeting.safePointId);

    return {
      meetingId: meeting.id,
      safePointName: safePoint?.name ?? meeting.safePointId,
      scheduledAt: meeting.scheduledAt,
      status: escrow.getStatus(),
      message: "Encuentro confirmado por ambas partes. El estado avanzó a MEETING_SCHEDULED.",
    };
  }
}
