import { invariant } from '../../../shared/contracts/error-contracts.js';
import type { Item } from '../domain/entities/Item.js';
export function updateTotalStock(item: Item, total: number): void {
  invariant(
    Number.isSafeInteger(total) &&
      total > 0 &&
      total >= item.quantity_reserved + item.quantity_delivered,
    422,
    'INVALID_STOCK',
    'El total no puede ser menor que las unidades reservadas y entregadas.',
  );
  item.quantity_total = total;
  item.quantity_available = total - item.quantity_reserved - item.quantity_delivered;
}
