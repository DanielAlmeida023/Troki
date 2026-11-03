import { randomUUID } from 'node:crypto';
import type { Clock } from '../../shared/clock.js';
import { invariant } from '../../shared/contracts/error-contracts.js';
import type { IUnitOfWork } from '../../shared/db/unit-of-work.js';
import type { IImageStorage } from './domain/IImageStorage.js';
import type { IImageSanitizer } from './domain/IImageSanitizer.js';
export class ImageService {
  constructor(
    private readonly db: IUnitOfWork,
    private readonly storage: IImageStorage,
    private readonly sanitizer: IImageSanitizer,
    private readonly clock: Clock,
  ) {}
  async upload(owner: string, input: Buffer) {
    const body = await this.sanitizer.sanitize(input);
    const id = randomUUID();
    const key = `${id}.webp`;
    await this.storage.put(key, body);
    try {
      await this.db.run({ userId: owner }, async (tx) => {
        await tx.query(
          'INSERT INTO item_images(id,owner_id,storage_key,size_bytes,created_at) VALUES($1,$2,$3,$4,$5)',
          [id, owner, key, body.length, this.clock.now()],
        );
      });
    } catch (error) {
      try {
        await this.storage.delete(key);
      } catch (cleanupError) {
        // Preserve the original persistence failure and retain diagnostics for reconciliation.
        if (error instanceof Error && error.cause === undefined)
          error.cause = new Error(`No se pudo eliminar la foto huérfana ${key}.`, {
            cause: cleanupError,
          });
      }
      throw error;
    }
    return {
      id,
      url: `/api/v1/items/images/${id}`,
      sizeBytes: body.length,
      contentType: 'image/webp',
    };
  }
  private async authorizedKey(id: string, user?: string): Promise<string> {
    const image = await this.db.run(
      { system: true },
      async (tx) =>
        (
          await tx.query<{ storage_key: string }>(
            `SELECT m.storage_key FROM item_images m WHERE m.id=$1 AND (m.owner_id=$2 OR EXISTS(SELECT 1 FROM item_photo_links p JOIN items i ON i.id=p.item_id WHERE p.image_id=m.id AND i.status='ACTIVE' AND i.expires_at>$3))`,
            [id, user ?? null, this.clock.now()],
          )
        ).rows[0],
    );
    invariant(image, 404, 'IMAGE_NOT_FOUND', 'Imagen no disponible.');
    return image.storage_key;
  }
  async resolveRead(id: string, user?: string): Promise<{ signedUrl: string } | { body: Buffer }> {
    const key = await this.authorizedKey(id, user);
    if (this.storage.createSignedReadUrl)
      return { signedUrl: await this.storage.createSignedReadUrl(key) };
    return { body: await this.storage.read(key) };
  }
}
