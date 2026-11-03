import { describe, it, expect, beforeEach } from "vitest";
import crypto from "node:crypto";
import { createContainer, AppContainer } from "../../src/core/container.js";
import { ACVCalculator } from "../../src/modules/gamification/services/ACVCalculator.js";
import { CategoryEnum } from "../../src/shared/contracts/exchange-contracts.js";
import { BadgeId } from "../../src/modules/gamification/domain/Badge.js";
import { UserImpactProfile } from "../../src/modules/gamification/domain/ImpactRecord.js";

describe("M10: GAM - Impact Gamification & LCA Calculations", () => {
  let container: AppContainer;
  const testUserId = crypto.randomUUID();

  beforeEach(() => {
    container = createContainer();
  });

  it("should accurately calculate LCA metrics according to ACV factors", () => {
    // 2 lab coats (BATAS): factor is 15.5 kg CO2e, 2700L water, 500g weight
    const labCoatSavings = ACVCalculator.calculate(CategoryEnum.BATAS, 2);
    expect(labCoatSavings.co2eKg).toBe(31.0);
    expect(labCoatSavings.waterLiters).toBe(5400.0);
    expect(labCoatSavings.wasteDivertedKg).toBe(1.0);

    // 1 book (LIBROS): factor is 2.7 kg CO2e, 1200L water, 800g weight
    const bookSavings = ACVCalculator.calculate(CategoryEnum.LIBROS, 1);
    expect(bookSavings.co2eKg).toBe(2.7);
    expect(bookSavings.waterLiters).toBe(1200.0);
    expect(bookSavings.wasteDivertedKg).toBe(0.8);
  });

  it("should progress through Troki badges automatically as exchanges increase", () => {
    const profile = UserImpactProfile.createDefault(testUserId);

    // 1st exchange -> NOVATO
    let newBadges = profile.recordExchange(2.7, 1200, 0.8, false);
    expect(newBadges.some((b) => b.id === BadgeId.NOVATO)).toBe(true);

    // 4 more exchanges (total 5) -> EXPLORADOR_CIRCULAR
    for (let i = 0; i < 4; i++) {
      newBadges = profile.recordExchange(2.7, 1200, 0.8, false);
    }
    expect(profile.totalExchanges).toBe(5);
    expect(profile.badges.has(BadgeId.EXPLORADOR_CIRCULAR)).toBe(true);

    // 10 more exchanges (total 15) -> DEFENSOR_CAMPUS
    for (let i = 0; i < 10; i++) {
      profile.recordExchange(2.7, 1200, 0.8, false);
    }
    expect(profile.totalExchanges).toBe(15);
    expect(profile.badges.has(BadgeId.DEFENSOR_CAMPUS)).toBe(true);

    // 15 more exchanges (total 30) -> HEROE_TROKI
    for (let i = 0; i < 15; i++) {
      profile.recordExchange(2.7, 1200, 0.8, false);
    }
    expect(profile.totalExchanges).toBe(30);
    expect(profile.badges.has(BadgeId.HEROE_TROKI)).toBe(true);
  });

  it("should award MENTOR_CACHIMBO badge after 3 exchanges supporting cachimbos", () => {
    const profile = UserImpactProfile.createDefault(testUserId);

    profile.recordExchange(5, 500, 0.5, true); // 1
    profile.recordExchange(5, 500, 0.5, true); // 2
    expect(profile.badges.has(BadgeId.MENTOR_CACHIMBO)).toBe(false);

    profile.recordExchange(5, 500, 0.5, true); // 3
    expect(profile.badges.has(BadgeId.MENTOR_CACHIMBO)).toBe(true);
  });

  it("should aggregate public campus metrics for interactive kiosk totem", async () => {
    const user1 = crypto.randomUUID();
    const user2 = crypto.randomUUID();

    const profile1 = UserImpactProfile.createDefault(user1);
    profile1.recordExchange(15.5, 2700, 0.5);
    await container.impactRepo.saveUserProfile(profile1);

    const profile2 = UserImpactProfile.createDefault(user2);
    profile2.recordExchange(8.2, 450, 0.25);
    await container.impactRepo.saveUserProfile(profile2);

    const kiosk = await container.getKioskMetricsUseCase.execute();
    expect(kiosk.totalExchangesCompleted).toBe(2);
    expect(kiosk.totalCo2eSavedKg).toBe(23.7);
    expect(kiosk.totalWaterSavedLiters).toBe(3150.0);
    expect(kiosk.totalWasteDivertedKg).toBe(0.75);
    expect(kiosk.activeStudentsCount).toBe(2);
  });

  it("should generate a verifiable digital certificate with SHA-256 hash proof", async () => {
    const profile = UserImpactProfile.createDefault(testUserId);
    profile.recordExchange(15.5, 2700, 0.5);
    await container.impactRepo.saveUserProfile(profile);

    const cert = await container.generateCertificateUseCase.execute(
      testUserId,
      "María Mercedes Rojas"
    );

    expect(cert.certificateId).toBeDefined();
    expect(cert.studentName).toBe("María Mercedes Rojas");
    expect(cert.totalCo2eSavedKg).toBe(15.5);
    expect(cert.totalWaterSavedLiters).toBe(2700);
    expect(cert.badgesEarned).toContain("Novato Sostenible");
    expect(cert.verificationHash).toMatch(/^[a-f0-9]{64}$/); // SHA-256
  });
});
