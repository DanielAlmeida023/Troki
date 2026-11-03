import { invariant } from '../../../shared/contracts/error-contracts.js';
import type { ValuationInput } from '../../../shared/contracts/marketplace-contracts.js';
import { valuationSchema } from '../../../shared/contracts/marketplace-contracts.js';
import { Trokilines } from '../../../shared/value-objects.js';
import type { IValuationEngine } from '../../../shared/contracts/valuation-contracts.js';
import { ValuationStrategyFactory } from '../domain/factories/ValuationStrategyFactory.js';
export function priceBand(suggested: number): { minTL: number; maxTL: number } {
  return suggested === 0
    ? { minTL: 0, maxTL: 0 }
    : {
        minTL: Math.max(10, Math.ceil((suggested * 85) / 100)),
        maxTL: Math.min(150, Math.floor((suggested * 115) / 100)),
      };
}
export class CalculatePriceUseCase implements IValuationEngine {
  constructor(private readonly factory = new ValuationStrategyFactory()) {}
  execute(input: ValuationInput) {
    input = valuationSchema.parse(input);
    const suggestedPriceTL = this.factory
      .getStrategy(input.category, input.isSolidarityDonation)
      .calculateSuggestedPrice(input.condition).value;
    const { minTL, maxTL } = priceBand(suggestedPriceTL);
    const unitPriceTL = Trokilines.of(input.customPriceTL ?? suggestedPriceTL).value;
    invariant(
      unitPriceTL >= minTL && unitPriceTL <= maxTL,
      422,
      'PRICE_OUTSIDE_BAND',
      `El precio debe estar entre ${minTL} y ${maxTL} TL.`,
    );
    return {
      suggestedPriceTL,
      unitPriceTL,
      minTL,
      maxTL,
      isSolidarityDonation: input.isSolidarityDonation,
    };
  }
}
