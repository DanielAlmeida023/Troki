import { ItemCondition } from '../../../../shared/contracts/exchange-contracts.js';
import { Trokilines } from '../../../../shared/value-objects.js';
import type { IValuationStrategy } from './IValuationStrategy.js';
const factors: Record<ItemCondition, number> = { EXCELENTE: 100, BUENO: 80, FUNCIONAL: 60 };
export class CategoryValuationStrategy implements IValuationStrategy {
  constructor(private readonly base: number) {}
  calculateSuggestedPrice(condition: ItemCondition): Trokilines {
    return Trokilines.of(Math.max(10, Math.round((this.base * factors[condition]) / 100)));
  }
}
export class LabCoatValuationStrategy extends CategoryValuationStrategy {
  constructor() {
    super(45);
  }
}
export class CalculatorValuationStrategy extends CategoryValuationStrategy {
  constructor() {
    super(125);
  }
}
export class BookValuationStrategy extends CategoryValuationStrategy {
  constructor() {
    super(45);
  }
}
export class Solidarity0TLValuationStrategy implements IValuationStrategy {
  calculateSuggestedPrice(): Trokilines {
    return Trokilines.of(0);
  }
}
