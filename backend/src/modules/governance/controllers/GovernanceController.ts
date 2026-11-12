import { ProcessGhostingUseCase } from "../usecases/ProcessGhostingUseCase.js";
import { SubmitReportUseCase, SubmitReportSchema } from "../usecases/SubmitReportUseCase.js";
import { ResolveDisputeUseCase, ResolveDisputeSchema } from "../usecases/ResolveDisputeUseCase.js";
import { IGovernanceRepository } from "../repositories/IGovernanceRepository.js";

export class GovernanceController {
  constructor(
    private processGhostingUseCase: ProcessGhostingUseCase,
    private submitReportUseCase: SubmitReportUseCase,
    private resolveDisputeUseCase: ResolveDisputeUseCase,
    private govRepo: IGovernanceRepository
  ) {}

  public async submitReport(body: unknown) {
    const dto = SubmitReportSchema.parse(body);
    return await this.submitReportUseCase.execute(dto);
  }

  public async checkGhosting(escrowId: string, referenceTime?: Date) {
    return await this.processGhostingUseCase.execute(escrowId, referenceTime);
  }

  public async listPending() {
    return await this.govRepo.listPendingReports();
  }

  public async listPendingReports() {
    return await this.listPending();
  }

  public async resolve(body: unknown) {
    const dto = ResolveDisputeSchema.parse(body);
    return await this.resolveDisputeUseCase.execute(dto);
  }

  public async resolveDispute(body: unknown) {
    return await this.resolve(body);
  }
}
