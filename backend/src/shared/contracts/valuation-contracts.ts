import type { ValuationInput } from './marketplace-contracts.js';
import type { SqlClient } from '../db/unit-of-work.js';
export interface ValuationResult {
  suggestedPriceTL: number;
  unitPriceTL: number;
  minTL: number;
  maxTL: number;
  isSolidarityDonation: boolean;
}
export interface IValuationEngine {
  execute(input: ValuationInput, tx?: SqlClient): ValuationResult | Promise<ValuationResult>;
}
