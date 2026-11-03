import crypto from "node:crypto";
import { IImpactRepository } from "../repositories/IImpactRepository.js";
import { UserImpactProfile } from "../domain/ImpactRecord.js";

export interface CertificatePayload {
  certificateId: string;
  userId: string;
  studentName?: string;
  totalExchanges: number;
  totalCo2eSavedKg: number;
  totalWaterSavedLiters: number;
  totalWasteDivertedKg: number;
  badgesEarned: string[];
  issuedAt: string;
  verificationHash: string;
}

export class GenerateCertificateUseCase {
  constructor(private impactRepo: IImpactRepository) {}

  public async execute(userId: string, studentName = "Estudiante PUCP"): Promise<CertificatePayload> {
    let profile = await this.impactRepo.getUserProfile(userId);
    if (!profile) {
      profile = UserImpactProfile.createDefault(userId);
    }

    const certificateId = crypto.randomUUID();
    const issuedAt = new Date().toISOString();
    const badgesEarned = Array.from(profile.badges.values()).map((b) => b.name);

    const rawData = [
      certificateId,
      userId,
      studentName,
      profile.totalExchanges.toString(),
      profile.totalCo2eSavedKg.toString(),
      profile.totalWaterSavedLiters.toString(),
      profile.totalWasteDivertedKg.toString(),
      badgesEarned.join(","),
      issuedAt,
    ].join("|");

    const verificationHash = crypto.createHash("sha256").update(rawData).digest("hex");

    return {
      certificateId,
      userId,
      studentName,
      totalExchanges: profile.totalExchanges,
      totalCo2eSavedKg: profile.totalCo2eSavedKg,
      totalWaterSavedLiters: profile.totalWaterSavedLiters,
      totalWasteDivertedKg: profile.totalWasteDivertedKg,
      badgesEarned,
      issuedAt,
      verificationHash,
    };
  }
}
