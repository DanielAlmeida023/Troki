import { CatalogItem } from "../domain/CatalogItem.js";
import { IItemStockReaderContract } from "../../../shared/contracts/exchange-contracts.js";

export interface ICatalogRepository extends IItemStockReaderContract {
  findById(id: string): Promise<CatalogItem | null>;
  save(item: CatalogItem): Promise<void>;
  create(item: CatalogItem): Promise<void>;
  search(params: {
    keyword?: string;
    category?: string;
    maxPriceTL?: number;
    onlyDonations?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ items: CatalogItem[]; total: number }>;
}
