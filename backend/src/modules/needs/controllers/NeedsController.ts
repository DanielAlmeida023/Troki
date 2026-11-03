import { PublishNeedUseCase, PublishNeedSchema } from "../usecases/PublishNeedUseCase.js";
import { INeedRepository } from "../repositories/INeedRepository.js";

export class NeedsController {
  constructor(
    private publishNeedUseCase: PublishNeedUseCase,
    private needRepo: INeedRepository
  ) {}

  public async publish(body: unknown) {
    const dto = PublishNeedSchema.parse(body);
    return await this.publishNeedUseCase.execute(dto);
  }

  public async listActive(category?: string) {
    return await this.needRepo.listActiveNeeds(category);
  }

  public async getOffers(needId: string) {
    return await this.needRepo.getOffersByNeedId(needId);
  }
}
