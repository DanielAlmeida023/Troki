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

  public addItem(item: TestCatalogItem): void {
    this.items.set(item.id, { ...item });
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

  public async restoreStockOnCancellation(itemId: string, releasedQty: number): Promise<void> {
    const item = this.items.get(itemId);
    if (item) {
      item.quantityAvailable += releasedQty;
    }
  }

  public async getItemDetails(itemId: string): Promise<TestCatalogItem | null> {
    const item = this.items.get(itemId);
    if (!item) return null;
    return item;
  }

  public clear(): void {
    this.items.clear();
  }
}
