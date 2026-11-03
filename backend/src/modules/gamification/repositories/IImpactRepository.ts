import { UserImpactProfile } from "../domain/ImpactRecord.js";

export interface GlobalImpactStats {
  totalExchangesCompleted: number;
  totalCo2eSavedKg: number;
  totalWaterSavedLiters: number;
  totalWasteDivertedKg: number;
  activeStudentsCount: number;
}

export interface IImpactRepository {
  getUserProfile(userId: string): Promise<UserImpactProfile | null>;
  saveUserProfile(profile: UserImpactProfile): Promise<void>;
  getGlobalStats(): Promise<GlobalImpactStats>;
}
