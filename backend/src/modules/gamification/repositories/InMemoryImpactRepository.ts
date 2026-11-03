import { IImpactRepository, GlobalImpactStats } from "./IImpactRepository.js";
import { UserImpactProfile } from "../domain/ImpactRecord.js";

export class InMemoryImpactRepository implements IImpactRepository {
  private profiles = new Map<string, UserImpactProfile>();

  public async getUserProfile(userId: string): Promise<UserImpactProfile | null> {
    return this.profiles.get(userId) ?? null;
  }

  public async saveUserProfile(profile: UserImpactProfile): Promise<void> {
    this.profiles.set(profile.userId, profile);
  }

  public async getGlobalStats(): Promise<GlobalImpactStats> {
    let totalExchangesCompleted = 0;
    let totalCo2eSavedKg = 0;
    let totalWaterSavedLiters = 0;
    let totalWasteDivertedKg = 0;

    for (const p of this.profiles.values()) {
      totalExchangesCompleted += p.totalExchanges;
      totalCo2eSavedKg += p.totalCo2eSavedKg;
      totalWaterSavedLiters += p.totalWaterSavedLiters;
      totalWasteDivertedKg += p.totalWasteDivertedKg;
    }

    return {
      totalExchangesCompleted,
      totalCo2eSavedKg: Number(totalCo2eSavedKg.toFixed(2)),
      totalWaterSavedLiters: Number(totalWaterSavedLiters.toFixed(1)),
      totalWasteDivertedKg: Number(totalWasteDivertedKg.toFixed(2)),
      activeStudentsCount: this.profiles.size,
    };
  }

  public clear(): void {
    this.profiles.clear();
  }
}
