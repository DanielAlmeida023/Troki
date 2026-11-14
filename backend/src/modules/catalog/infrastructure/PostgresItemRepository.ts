import { invariant } from '../../../shared/contracts/error-contracts.js';
import type { SqlClient } from '../../../shared/db/unit-of-work.js';
import type { Item } from '../domain/entities/Item.js';
import type { IItemRepository } from '../domain/repositories/IItemRepository.js';
export const itemColumns = `i.id,i.owner_id,i.title,i.description,i.category,i.condition,i.specs,i.operational_checklist,
  i.unit_price_tl,i.is_solidarity_donation,i.preferred_safe_point,i.quantity_total,i.quantity_available,i.quantity_reserved,
  i.quantity_delivered,i.status,i.created_at,i.last_activity_at,i.expires_at,
  ARRAY(SELECT image_id FROM item_photo_links p WHERE p.item_id=i.id ORDER BY position) AS image_ids,
  (EXISTS(SELECT 1 FROM escrows e WHERE e.item_id=i.id) OR i.quantity_reserved > 0 OR i.quantity_delivered > 0) AS has_orders`;
export class PostgresItemRepository implements IItemRepository {
  constructor(private readonly tx: SqlClient) {}
  async findById(id: string, lock = false): Promise<Item | undefined> {
    return (
      await this.tx.query<Item>(
        `SELECT ${itemColumns} FROM items i WHERE id=$1 ${lock ? 'FOR UPDATE OF i' : ''}`,
        [id],
      )
    ).rows[0];
  }
  async findByOwner(ownerId: string): Promise<Item[]> {
    return (
      await this.tx.query<Item>(
        `SELECT ${itemColumns} FROM items i WHERE owner_id=$1 AND status IN ('ACTIVE', 'PAUSED') ORDER BY created_at DESC`,
        [ownerId],
      )
    ).rows;
  }
  async insert(i: Item): Promise<void> {
    await this.tx.query(
      `INSERT INTO items(id,owner_id,title,description,category,condition,specs,operational_checklist,unit_price_tl,is_solidarity_donation,preferred_safe_point,quantity_total,quantity_available,created_at,last_activity_at,expires_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12,$13,$13,$14)`,
      [
        i.id,
        i.owner_id,
        i.title,
        i.description,
        i.category,
        i.condition,
        i.specs,
        i.operational_checklist,
        i.unit_price_tl,
        i.is_solidarity_donation,
        i.preferred_safe_point,
        i.quantity_total,
        i.created_at,
        i.expires_at,
      ],
    );
    await this.replaceImages(i.id, i.owner_id, i.image_ids);
  }
  async update(i: Item): Promise<void> {
    await this.tx.query(
      `UPDATE items SET title=$2,description=$3,condition=$4,specs=$5,operational_checklist=$6,unit_price_tl=$7,is_solidarity_donation=$8,preferred_safe_point=$9,quantity_total=$10,quantity_available=$11,status=$12,last_activity_at=$13,expires_at=$14 WHERE id=$1`,
      [
        i.id,
        i.title,
        i.description,
        i.condition,
        i.specs,
        i.operational_checklist,
        i.unit_price_tl,
        i.is_solidarity_donation,
        i.preferred_safe_point,
        i.quantity_total,
        i.quantity_available,
        i.status,
        i.last_activity_at,
        i.expires_at,
      ],
    );
  }
  async replaceImages(itemId: string, ownerId: string, imageIds: string[]): Promise<void> {
    const images = await this.tx.query(
      'SELECT id FROM item_images WHERE id=ANY($1::uuid[]) AND owner_id=$2 FOR UPDATE',
      [imageIds, ownerId],
    );
    invariant(
      images.rowCount === imageIds.length,
      422,
      'INVALID_IMAGES',
      'Todas las fotos deben existir y pertenecer al autor.',
    );
    const used = await this.tx.query(
      'SELECT image_id FROM item_photo_links WHERE image_id=ANY($1::uuid[]) AND item_id<>$2',
      [imageIds, itemId],
    );
    invariant(
      used.rowCount === 0,
      409,
      'IMAGE_ALREADY_USED',
      'Una foto ya pertenece a otra publicación.',
    );
    await this.tx.query('DELETE FROM item_photo_links WHERE item_id=$1', [itemId]);
    for (const [position, image] of imageIds.entries())
      await this.tx.query(
        'INSERT INTO item_photo_links(item_id,image_id,position) VALUES($1,$2,$3)',
        [itemId, image, position],
      );
  }
  async delete(id: string): Promise<void> {
    await this.tx.query('DELETE FROM item_photo_links WHERE item_id=$1', [id]);
    await this.tx.query('DELETE FROM user_favorites WHERE item_id=$1', [id]);
    await this.tx.query('DELETE FROM fifo_queue WHERE item_id=$1', [id]);
    const res = await this.tx.query('DELETE FROM items WHERE id=$1', [id]);
    invariant(
      res.rowCount !== null && res.rowCount > 0,
      404,
      'ITEM_NOT_FOUND',
      'No se pudo eliminar la publicación.',
    );
  }
}
