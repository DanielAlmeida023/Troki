import { Badge, BadgeId, BADGE_DEFINITIONS } from "./Badge.js";

export interface UserImpactStats {
  userId: string;
  totalExchanges: number;
  cachimboExchanges: number;
  totalCo2eSavedKg: number;
  totalWaterSavedLiters: number;
  totalWasteDivertedKg: number;
  badges: Badge[];
  currentLevel?: string;
  level?: string;
  updatedAt: string;
}

export class UserImpactProfile {
  public readonly userId: string;
  public totalExchanges: number;
  public cachimboExchanges: number;
  public totalCo2eSavedKg: number;
  public totalWaterSavedLiters: number;
  public totalWasteDivertedKg: number;
  public badges: Map<BadgeId, Badge>;
  public updatedAt: string;

  constructor(stats: UserImpactStats) {
    this.userId = stats.userId;
    this.totalExchanges = stats.totalExchanges;
    this.cachimboExchanges = stats.cachimboExchanges;
    this.totalCo2eSavedKg = stats.totalCo2eSavedKg;
    this.totalWaterSavedLiters = stats.totalWaterSavedLiters;
    this.totalWasteDivertedKg = stats.totalWasteDivertedKg;
    this.badges = new Map(stats.badges.map((b) => [b.id, b]));
    this.updatedAt = stats.updatedAt;
  }

  public static createDefault(userId: string): UserImpactProfile {
    return new UserImpactProfile({
      userId,
      totalExchanges: 0,
      cachimboExchanges: 0,
      totalCo2eSavedKg: 0,
      totalWaterSavedLiters: 0,
      totalWasteDivertedKg: 0,
      badges: [],
      updatedAt: new Date().toISOString(),
    });
  }

  public recordExchange(co2eKg: number, waterLiters: number, wasteKg: number, isCachimboPartner = false): Badge[] {
    this.totalExchanges += 1;
    if (isCachimboPartner) {
      this.cachimboExchanges += 1;
    }
    this.totalCo2eSavedKg = Number((this.totalCo2eSavedKg + co2eKg).toFixed(2));
    this.totalWaterSavedLiters = Number((this.totalWaterSavedLiters + waterLiters).toFixed(1));
    this.totalWasteDivertedKg = Number((this.totalWasteDivertedKg + wasteKg).toFixed(2));
    this.updatedAt = new Date().toISOString();

    return this.evaluateBadges();
  }

  public evaluateBadges(): Badge[] {
    const newlyEarned: Badge[] = [];
    const now = new Date().toISOString();

    const checkAndAward = (badgeId: BadgeId, condition: boolean) => {
      if (condition && !this.badges.has(badgeId)) {
        const def = BADGE_DEFINITIONS[badgeId];
        const badge: Badge = {
          id: badgeId,
          name: def.name,
          description: def.description,
          icon: def.icon,
          awardedAt: now,
        };
        this.badges.set(badgeId, badge);
        newlyEarned.push(badge);
      }
    };

    checkAndAward(BadgeId.NOVATO, this.totalExchanges >= 1);
    checkAndAward(BadgeId.EXPLORADOR_CIRCULAR, this.totalExchanges >= 5);
    checkAndAward(BadgeId.DEFENSOR_CAMPUS, this.totalExchanges >= 15);
    checkAndAward(BadgeId.HEROE_TROKI, this.totalExchanges >= 30);
    checkAndAward(BadgeId.MENTOR_CACHIMBO, this.cachimboExchanges >= 3);

    return newlyEarned;
  }

  public computeLevel(): string {
    if (this.totalExchanges >= 30) return "Héroe Troki";
    if (this.totalExchanges >= 15) return "Defensor del Campus";
    if (this.totalExchanges >= 5) return "Explorador Circular";
    if (this.totalExchanges >= 1) return "Activo Circular PUCP";
    return "Novato Sostenible";
  }

  public toJSON(): UserImpactStats {
    const level = this.computeLevel();
    return {
      userId: this.userId,
      totalExchanges: this.totalExchanges,
      cachimboExchanges: this.cachimboExchanges,
      totalCo2eSavedKg: this.totalCo2eSavedKg,
      totalWaterSavedLiters: this.totalWaterSavedLiters,
      totalWasteDivertedKg: this.totalWasteDivertedKg,
      badges: Array.from(this.badges.values()),
      currentLevel: level,
      level,
      updatedAt: this.updatedAt,
    };
  }
}
