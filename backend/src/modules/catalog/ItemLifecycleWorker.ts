import type { Clock } from '../../shared/clock.js';
import type { IUnitOfWork } from '../../shared/db/unit-of-work.js';
export class ItemLifecycleWorker {
  constructor(
    private readonly db: IUnitOfWork,
    private readonly clock: Clock,
  ) {}
  run() {
    return this.db.run({ system: true }, async (tx) => {
      const now = this.clock.now();
      const items = await tx.query(
        "UPDATE items SET status='EXPIRED' WHERE status='ACTIVE' AND expires_at <= $1 RETURNING id",
        [now],
      );
      const needs = await tx.query(
        "UPDATE needs SET status='EXPIRED' WHERE status='OPEN' AND expires_at <= $1 RETURNING id",
        [now],
      );
      await tx.query('DELETE FROM sessions WHERE expires_at <= $1', [now]);
      await tx.query('DELETE FROM auth_challenges WHERE expires_at <= $1', [now]);
      return { itemsExpired: items.rowCount ?? 0, needsExpired: needs.rowCount ?? 0 };
    });
  }
}
