import { IImpactRepository } from "../repositories/IImpactRepository.js";
import { UserImpactProfile } from "../domain/ImpactRecord.js";

export class GetUserImpactUseCase {
  constructor(private impactRepo: IImpactRepository) {}

  public async execute(userId: string) {
    let profile = await this.impactRepo.getUserProfile(userId);
    if (!profile) {
      profile = UserImpactProfile.createDefault(userId);
      await this.impactRepo.saveUserProfile(profile);
    }
    return profile.toJSON();
  }
}
