import { IImpactRepository } from "../repositories/IImpactRepository.js";

export class GetKioskMetricsUseCase {
  constructor(private impactRepo: IImpactRepository) {}

  public async execute() {
    return await this.impactRepo.getGlobalStats();
  }
}
