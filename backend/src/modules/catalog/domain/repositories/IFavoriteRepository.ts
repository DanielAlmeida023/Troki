export interface IFavoriteRepository {
  listByUser(userId: string): Promise<string[]>;
  add(userId: string, itemId: string): Promise<void>;
  remove(userId: string, itemId: string): Promise<void>;
  isFavorite(userId: string, itemId: string): Promise<boolean>;
}
