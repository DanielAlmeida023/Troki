import {
  CategoryEnum,
  IItemStockReaderContract,
} from "../contracts/exchange-contracts.js";

export interface TestCatalogItem {
  id: string;
  sellerId: string;
  title: string;
  category: CategoryEnum;
  unitPriceTL: number;
  isSolidarityDonation: boolean;
  quantityAvailable: number;
}

export class InMemoryItemStockReader implements IItemStockReaderContract {
  private items = new Map<string, TestCatalogItem>();
  private userFreshmanFlags = new Map<string, boolean>();

  public addItem(item: TestCatalogItem): void {
    this.items.set(item.id, { ...item });
  }

  public setUserFreshman(userId: string, isFreshman: boolean): void {
    this.userFreshmanFlags.set(userId, isFreshman);
  }

  public async isUserFreshman(userId: string): Promise<boolean | undefined> {
    return this.userFreshmanFlags.get(userId);
  }

  public async checkStockAvailability(
    itemId: string,
    requestedQty: number
  ): Promise<{ isAvailable: boolean; currentStock: number }> {
    const item = this.items.get(itemId);
    if (!item) {
      return { isAvailable: false, currentStock: 0 };
    }
    return {
      isAvailable: item.quantityAvailable >= requestedQty,
      currentStock: item.quantityAvailable,
    };
  }

  public async reserveStock(itemId: string, quantityToReserve: number): Promise<boolean> {
    const item = this.items.get(itemId);
    if (!item || item.quantityAvailable < quantityToReserve) {
      return false;
    }
    item.quantityAvailable -= quantityToReserve;
    return true;
  }

  public async restoreStockOnCancellation(itemId: string, releasedQty: number): Promise<void> {
    const item = this.items.get(itemId);
    if (item) {
      item.quantityAvailable += releasedQty;
    }
  }

  public async completeReservedStock(_itemId: string, _completedQty: number): Promise<void> {
    // In-memory adapter already decremented quantityAvailable on reserveStock.
  }

  public async getItemDetails(itemId: string): Promise<TestCatalogItem | null> {
    const item = this.items.get(itemId);
    if (!item) return null;
    return item;
  }

  public clear(): void {
    this.items.clear();
    this.userFreshmanFlags.clear();
  }
}
