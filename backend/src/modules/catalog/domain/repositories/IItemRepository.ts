import type { Item } from '../entities/Item.js';
export interface IItemRepository {
  findById(id: string, lock?: boolean): Promise<Item | undefined>;
  findByOwner?(ownerId: string): Promise<Item[]>;
  insert(item: Item): Promise<void>;
  update(item: Item): Promise<void>;
  replaceImages(itemId: string, ownerId: string, imageIds: string[]): Promise<void>;
  delete?(id: string): Promise<void>;
}
