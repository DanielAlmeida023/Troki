import type { IUnitOfWork, SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IImpactRepository, GlobalImpactStats } from './IImpactRepository.js';
import { UserImpactProfile } from '../domain/ImpactRecord.js';
import { type Badge, BadgeId } from '../domain/Badge.js';
import { ACVCalculator } from '../services/ACVCalculator.js';
import { CategoryEnum } from '../../../shared/contracts/exchange-contracts.js';

export type DbExecutor = SqlClient | IUnitOfWork;

function withTx<T>(db: DbExecutor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
  if ('query' in db) return work(db);
  return db.run({ system: true }, work);
}

interface ImpactProfileRow {
  user_id: string;
  total_exchanges: number;
  cachimbo_exchanges: number;
  total_co2e_saved_kg: string | number;
  total_water_saved_liters: string | number;
  total_waste_diverted_kg: string | number;
  updated_at: string | Date;
}

interface UserBadgeRow {
  badge_id: string;
  name: string;
  description: string;
  icon: string;
  awarded_at: string | Date;
}

export class PostgresImpactRepository implements IImpactRepository {
  constructor(private readonly db: DbExecutor) {}

  public async getUserProfile(userId: string): Promise<UserImpactProfile | null> {
    return withTx(this.db, async (tx) => {
      const profileRes = await tx.query<ImpactProfileRow>(
        `SELECT user_id, total_exchanges, cachimbo_exchanges,
                total_co2e_saved_kg, total_water_saved_liters, total_waste_diverted_kg, updated_at
         FROM user_impact_profiles
         WHERE user_id = $1`,
        [userId],
      );
      if (profileRes.rows.length === 0 || !profileRes.rows[0]) return null;
      const row = profileRes.rows[0];

      const badgesRes = await tx.query<UserBadgeRow>(
        `SELECT badge_id, name, description, icon, awarded_at
         FROM user_badges
         WHERE user_id = $1
         ORDER BY awarded_at ASC`,
        [userId],
      );

      const badges: Badge[] = badgesRes.rows.map((b) => ({
        id: b.badge_id as BadgeId,
        name: b.name,
        description: b.description,
        icon: b.icon,
        awardedAt:
          b.awarded_at instanceof Date ? b.awarded_at.toISOString() : String(b.awarded_at),
      }));

      return new UserImpactProfile({
        userId: row.user_id,
        totalExchanges: row.total_exchanges,
        cachimboExchanges: row.cachimbo_exchanges,
        totalCo2eSavedKg: Number(row.total_co2e_saved_kg),
        totalWaterSavedLiters: Number(row.total_water_saved_liters),
        totalWasteDivertedKg: Number(row.total_waste_diverted_kg),
        badges,
        updatedAt:
          row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
      });
    });
  }

  public async saveUserProfile(profile: UserImpactProfile): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO user_impact_profiles (
          user_id, total_exchanges, cachimbo_exchanges,
          total_co2e_saved_kg, total_water_saved_liters, total_waste_diverted_kg, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id) DO UPDATE
        SET total_exchanges = EXCLUDED.total_exchanges,
            cachimbo_exchanges = EXCLUDED.cachimbo_exchanges,
            total_co2e_saved_kg = EXCLUDED.total_co2e_saved_kg,
            total_water_saved_liters = EXCLUDED.total_water_saved_liters,
            total_waste_diverted_kg = EXCLUDED.total_waste_diverted_kg,
            updated_at = EXCLUDED.updated_at`,
        [
          profile.userId,
          profile.totalExchanges,
          profile.cachimboExchanges,
          profile.totalCo2eSavedKg,
          profile.totalWaterSavedLiters,
          profile.totalWasteDivertedKg,
          profile.updatedAt,
        ],
      );

      for (const badge of profile.badges.values()) {
        await tx.query(
          `INSERT INTO user_badges (user_id, badge_id, name, description, icon, awarded_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (user_id, badge_id) DO NOTHING`,
          [
            profile.userId,
            badge.id,
            badge.name,
            badge.description,
            badge.icon,
            badge.awardedAt,
          ],
        );
      }
    });
  }

  public async getGlobalStats(): Promise<GlobalImpactStats> {
    return withTx(this.db, async (tx) => {
      const completed = await tx.query<{ category: CategoryEnum; quantity: string }>(
        `SELECT coalesce(i.category, n.category, 'LIBROS') AS category,
                sum(e.quantity_committed) AS quantity
         FROM escrows e
         LEFT JOIN items i ON i.id = e.item_id
         LEFT JOIN needs n ON n.id = e.need_id
         WHERE e.status = 'COMPLETED'
         GROUP BY coalesce(i.category, n.category, 'LIBROS')`,
      );
      const savings = completed.rows.reduce((total, row) => {
        const impact = ACVCalculator.calculate(row.category, Number(row.quantity));
        total.co2eKg += impact.co2eKg;
        total.waterLiters += impact.waterLiters;
        total.wasteDivertedKg += impact.wasteDivertedKg;
        return total;
      }, { co2eKg: 0, waterLiters: 0, wasteDivertedKg: 0 });
      const res = await tx.query<{
        total_exchanges: number;
        active_students: number;
      }>(
        `SELECT
          (SELECT count(*)::integer FROM escrows WHERE status = 'COMPLETED') AS total_exchanges,
          count(DISTINCT id)::integer AS active_students
         FROM (SELECT buyer_id AS id FROM escrows WHERE status = 'COMPLETED'
               UNION ALL SELECT seller_id FROM escrows WHERE status = 'COMPLETED') participants`,
      );
      const row = res.rows[0]!;
      return {
        totalExchangesCompleted: row.total_exchanges,
        totalCo2eSavedKg: Number(savings.co2eKg.toFixed(2)),
        totalWaterSavedLiters: Number(savings.waterLiters.toFixed(1)),
        totalWasteDivertedKg: Number(savings.wasteDivertedKg.toFixed(2)),
        activeStudentsCount: row.active_students,
      };
    });
  }
}
