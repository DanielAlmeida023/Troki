import type { ItemCondition } from '../../../../shared/contracts/exchange-contracts.js';
import type { Trokilines } from '../../../../shared/value-objects.js';
export interface IValuationStrategy {
  calculateSuggestedPrice(condition: ItemCondition): Trokilines;
}
