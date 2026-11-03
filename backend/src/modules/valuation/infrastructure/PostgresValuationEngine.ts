import { invariant } from '../../../shared/contracts/error-contracts.js';
import {
  valuationSchema,
  type ValuationInput,
} from '../../../shared/contracts/marketplace-contracts.js';
import type {
  IValuationEngine,
  ValuationResult,
} from '../../../shared/contracts/valuation-contracts.js';
import type { IUnitOfWork, SqlClient } from '../../../shared/db/unit-of-work.js';
import { ValuationStrategyFactory } from '../domain/factories/ValuationStrategyFactory.js';
import { CategoryValuationStrategy } from '../domain/strategies/CategoryStrategies.js';
import { CalculatePriceUseCase } from '../use-cases/CalculatePriceUseCase.js';

// Persisted category parameters are authoritative. Calculations and rules remain in the pure engine.
export class PostgresValuationEngine implements IValuationEngine {
  constructor(private readonly db: IUnitOfWork) {}
  async execute(input: ValuationInput, tx?: SqlClient): Promise<ValuationResult> {
    input = valuationSchema.parse(input);
    const calculate = async (client: SqlClient) => {
      const category = (
        await client.query<{ base_price_tl: number }>(
          'SELECT base_price_tl FROM categories WHERE code=$1',
          [input.category],
        )
      ).rows[0];
      invariant(category, 422, 'UNKNOWN_CATEGORY', 'Categoría sin parámetros de tasación.');
      const factory = new ValuationStrategyFactory();
      factory.register(input.category, new CategoryValuationStrategy(category.base_price_tl));
      return new CalculatePriceUseCase(factory).execute(input);
    };
    return tx ? calculate(tx) : this.db.run({}, calculate);
  }
}
