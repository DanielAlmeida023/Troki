import { CategoryEnum } from '../../../../shared/contracts/exchange-contracts.js';
import { invariant } from '../../../../shared/contracts/error-contracts.js';
import {
  BookValuationStrategy,
  CalculatorValuationStrategy,
  CategoryValuationStrategy,
  LabCoatValuationStrategy,
  Solidarity0TLValuationStrategy,
} from '../strategies/CategoryStrategies.js';
import type { IValuationStrategy } from '../strategies/IValuationStrategy.js';
export class ValuationStrategyFactory {
  private readonly strategies = new Map<CategoryEnum, IValuationStrategy>([
    [CategoryEnum.BATAS, new LabCoatValuationStrategy()],
    [CategoryEnum.CALCULADORAS, new CalculatorValuationStrategy()],
    [CategoryEnum.LIBROS, new BookValuationStrategy()],
    [CategoryEnum.DIBUJO, new CategoryValuationStrategy(40)],
    [CategoryEnum.MAQUETAS, new CategoryValuationStrategy(25)],
    [CategoryEnum.ACCESORIOS, new CategoryValuationStrategy(20)],
  ]);
  register(category: CategoryEnum, strategy: IValuationStrategy): void {
    this.strategies.set(category, strategy);
  }
  getStrategy(category: CategoryEnum, solidarity: boolean): IValuationStrategy {
    if (solidarity) return new Solidarity0TLValuationStrategy();
    const strategy = this.strategies.get(category);
    invariant(strategy, 422, 'UNKNOWN_CATEGORY', 'Categoría sin estrategia de tasación.');
    return strategy;
  }
}
