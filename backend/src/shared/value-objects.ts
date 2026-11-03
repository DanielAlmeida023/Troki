import { invariant } from './contracts/error-contracts.js';
export class Trokilines {
  private constructor(readonly value: number) {
    invariant(
      Number.isSafeInteger(value) && value >= 0,
      422,
      'INVALID_TL',
      'Los TL deben ser enteros no negativos.',
    );
  }
  static of(value: number): Trokilines {
    return new Trokilines(value);
  }
}
export class Quantity {
  private constructor(readonly value: number) {
    invariant(
      Number.isSafeInteger(value) && value >= 0,
      422,
      'INVALID_QUANTITY',
      'La cantidad debe ser un entero no negativo.',
    );
  }
  static of(value: number): Quantity {
    return new Quantity(value);
  }
}
