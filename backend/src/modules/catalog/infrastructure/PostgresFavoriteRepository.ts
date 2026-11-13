import type { SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IFavoriteRepository } from '../domain/repositories/IFavoriteRepository.js';

export class PostgresFavoriteRepository implements IFavoriteRepository {
  constructor(private readonly tx: SqlClient) {}

  async listByUser(userId: string): Promise<string[]> {
    const res = await this.tx.query<{ item_id: string }>(
      'SELECT item_id FROM public.user_favorites WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return res.rows.map((r) => r.item_id);
  }

  async add(userId: string, itemId: string): Promise<void> {
    await this.tx.query(
      'INSERT INTO public.user_favorites (user_id, item_id) VALUES ($1, $2) ON CONFLICT (user_id, item_id) DO NOTHING',
      [userId, itemId],
    );
  }

  async remove(userId: string, itemId: string): Promise<void> {
    await this.tx.query(
      'DELETE FROM public.user_favorites WHERE user_id = $1 AND item_id = $2',
      [userId, itemId],
    );
  }

  async isFavorite(userId: string, itemId: string): Promise<boolean> {
    const res = await this.tx.query(
      'SELECT 1 FROM public.user_favorites WHERE user_id = $1 AND item_id = $2',
      [userId, itemId],
    );
    return (res.rowCount ?? 0) > 0;
  }
}
