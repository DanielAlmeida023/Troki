import { ProposeMeetingUseCase, ProposeMeetingSchema } from "../usecases/ProposeMeetingUseCase.js";
import { AcceptMeetingUseCase, AcceptMeetingSchema } from "../usecases/AcceptMeetingUseCase.js";
import { UpdateMeetingStatusUseCase, UpdateMeetingStatusSchema } from "../usecases/UpdateMeetingStatusUseCase.js";
import { GetMeetingDetailsUseCase } from "../usecases/GetMeetingDetailsUseCase.js";
import { ISafePointRepository } from "../repositories/IMeetingRepository.js";

export class MeetingController {
  constructor(
    private proposeMeetingUseCase: ProposeMeetingUseCase,
    private acceptMeetingUseCase: AcceptMeetingUseCase,
    private updateStatusUseCase: UpdateMeetingStatusUseCase,
    private getMeetingDetailsUseCase: GetMeetingDetailsUseCase,
    private safePointRepo: ISafePointRepository
  ) {}

  public async getSafePoints() {
    return await this.safePointRepo.getAll();
  }

  public async listSafePoints() {
    return await this.getSafePoints();
  }

  public async propose(body: unknown) {
    const dto = ProposeMeetingSchema.parse(body);
    return await this.proposeMeetingUseCase.execute(dto);
  }

  public async accept(body: unknown) {
    const dto = AcceptMeetingSchema.parse(body);
    return await this.acceptMeetingUseCase.execute(dto);
  }

  public async updateStatus(body: unknown) {
    const dto = UpdateMeetingStatusSchema.parse(body);
    return await this.updateStatusUseCase.execute(dto);
  }

  public async getDetails(escrowId: string) {
    return await this.getMeetingDetailsUseCase.execute(escrowId);
  }
}
