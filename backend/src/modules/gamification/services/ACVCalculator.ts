import { CategoryEnum } from "../../../shared/contracts/exchange-contracts.js";

export interface CategoryLCAFactor {
  weightGrams: number;
  co2eKg: number;
  waterLiters: number;
}

export const LCA_FACTORS: Record<CategoryEnum, CategoryLCAFactor> = {
  [CategoryEnum.BATAS]: {
    weightGrams: 500,
    co2eKg: 15.5,
    waterLiters: 2700,
  },
  [CategoryEnum.LIBROS]: {
    weightGrams: 800,
    co2eKg: 2.7,
    waterLiters: 1200,
  },
  [CategoryEnum.CALCULADORAS]: {
    weightGrams: 250,
    co2eKg: 8.2,
    waterLiters: 450,
  },
  [CategoryEnum.DIBUJO]: {
    weightGrams: 600,
    co2eKg: 4.1,
    waterLiters: 800,
  },
  [CategoryEnum.MAQUETAS]: {
    weightGrams: 1200,
    co2eKg: 9.8,
    waterLiters: 1500,
  },
  [CategoryEnum.ACCESORIOS]: {
    weightGrams: 300,
    co2eKg: 3.2,
    waterLiters: 500,
  },
};

export interface ImpactSavings {
  co2eKg: number;
  waterLiters: number;
  wasteDivertedKg: number;
}

export class ACVCalculator {
  public static calculate(category: CategoryEnum, quantity: number): ImpactSavings {
    const factor = LCA_FACTORS[category] ?? {
      weightGrams: 500,
      co2eKg: 3.0,
      waterLiters: 500,
    };

    const co2eKg = Number((factor.co2eKg * quantity).toFixed(2));
    const waterLiters = Number((factor.waterLiters * quantity).toFixed(1));
    const wasteDivertedKg = Number(((factor.weightGrams * quantity) / 1000).toFixed(2));

    return {
      co2eKg,
      waterLiters,
      wasteDivertedKg,
    };
  }
}
