import type { IFavoriteRepository } from '../domain/repositories/IFavoriteRepository.js';

export class InMemoryFavoriteRepository implements IFavoriteRepository {
  private favorites = new Map<string, Set<string>>();

  async listByUser(userId: string): Promise<string[]> {
    return Array.from(this.favorites.get(userId) ?? []);
  }

  async add(userId: string, itemId: string): Promise<void> {
    if (!this.favorites.has(userId)) {
      this.favorites.set(userId, new Set());
    }
    this.favorites.get(userId)!.add(itemId);
  }

  async remove(userId: string, itemId: string): Promise<void> {
    this.favorites.get(userId)?.delete(itemId);
  }

  async isFavorite(userId: string, itemId: string): Promise<boolean> {
    return this.favorites.get(userId)?.has(itemId) ?? false;
  }
}
