import { IMeetingRepository, ISafePointRepository } from "../repositories/IMeetingRepository.js";
import { EntityNotFoundException } from "../../../shared/contracts/error-contracts.js";

export class GetMeetingDetailsUseCase {
  constructor(
    private meetingRepo: IMeetingRepository,
    private safePointRepo: ISafePointRepository
  ) {}

  public async execute(escrowId: string) {
    const meeting = await this.meetingRepo.findByEscrowId(escrowId);
    if (!meeting) {
      throw new EntityNotFoundException("Coordinación de encuentro para el escrow", escrowId);
    }

    const safePoint = await this.safePointRepo.findById(meeting.safePointId);

    return {
      meeting: meeting.toJSON(),
      safePointDetails: safePoint ?? null,
    };
  }
}
