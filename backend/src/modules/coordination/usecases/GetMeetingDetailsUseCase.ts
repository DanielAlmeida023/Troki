import { IMeetingRepository, ISafePointRepository } from "../repositories/IMeetingRepository.js";
import { EntityNotFoundException } from "../../../shared/contracts/error-contracts.js";

export class GetMeetingDetailsUseCase {
  constructor(
    private meetingRepo: IMeetingRepository,
    private safePointRepo: ISafePointRepository
  ) {}

  public async execute(idOrEscrowId: string) {
    const meeting =
      (await this.meetingRepo.findByEscrowId(idOrEscrowId)) ??
      (await this.meetingRepo.findById(idOrEscrowId));
    if (!meeting) {
      throw new EntityNotFoundException("Coordinación de encuentro", idOrEscrowId);
    }

    const safePoint = await this.safePointRepo.findById(meeting.safePointId);
    const json = meeting.toJSON();

    return {
      ...json,
      meeting: json,
      safePointDetails: safePoint ?? null,
    };
  }
}
