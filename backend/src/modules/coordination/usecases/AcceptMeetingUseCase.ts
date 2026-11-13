import { z } from "zod";
import { IMeetingRepository, ISafePointRepository } from "../repositories/IMeetingRepository.js";
import { IEscrowRepository } from "../../escrow/repositories/IEscrowRepository.js";
import {
  AttireColorEnum,
  AttireUpperEnum,
  EscrowStatus,
} from "../../../shared/contracts/exchange-contracts.js";
import {
  DomainHttpException,
  EntityNotFoundException,
  InvalidOperationException,
} from "../../../shared/contracts/error-contracts.js";

export const AcceptMeetingSchema = z
  .object({
    meetingId: z.string().uuid().optional(),
    escrowId: z.string().uuid().optional(),
    userId: z.string().uuid(),
    attire: z
      .object({
        color: z.nativeEnum(AttireColorEnum).default(AttireColorEnum.AZUL),
        upper: z.nativeEnum(AttireUpperEnum).default(AttireUpperEnum.POLO),
      })
      .default({ color: AttireColorEnum.AZUL, upper: AttireUpperEnum.POLO }),
  })
  .refine((data) => data.meetingId || data.escrowId, {
    message: "Debes proporcionar meetingId o escrowId",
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
    let meeting = dto.meetingId ? await this.meetingRepo.findById(dto.meetingId) : null;
    if (!meeting && dto.escrowId) {
      meeting = await this.meetingRepo.findByEscrowId(dto.escrowId);
    }
    if (!meeting) {
      throw new EntityNotFoundException("Coordinación de encuentro", dto.meetingId || dto.escrowId || "desconocido");
    }

    const escrow = await this.escrowRepo.findById(meeting.escrowId);
    if (!escrow) {
      throw new EntityNotFoundException("Contrato de custodia", meeting.escrowId);
    }

    if (escrow.buyerId !== dto.userId && escrow.sellerId !== dto.userId) {
      throw new DomainHttpException({
        status: 403,
        code: "ERR_UNAUTHORIZED_COORDINATION",
        title: "No autorizado",
        detail: "Solo la contraparte del intercambio puede confirmar el encuentro.",
      });
    }

    if (meeting.proposerId === dto.userId) {
      throw new InvalidOperationException(
        "ERR_PROPOSER_CANNOT_ACCEPT_OWN",
        "No puedes aceptar tu propia propuesta. Espera la confirmación de la contraparte."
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
