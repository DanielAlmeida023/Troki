import { DomainHttpException } from "../../../shared/contracts/error-contracts.js";

/**
 * Trokilines Value Object to eliminate primitive obsession.
 * Trokilines (TL) are discrete integer units (0 to max 10,000 TL per wallet).
 */
export class Trokilines {
  private readonly value: number;

  constructor(amount: number) {
    if (!Number.isInteger(amount)) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_INVALID_TROKILINES_FORMAT",
        title: "Valor de Trokilines Inválido",
        detail: `Los Trokilines deben ser números enteros exactos. Valor recibido: ${amount}`,
      });
    }
    this.value = amount;
  }

  public static of(amount: number): Trokilines {
    return new Trokilines(amount);
  }

  public static zero(): Trokilines {
    return new Trokilines(0);
  }

  public getAmount(): number {
    return this.value;
  }

  public isPositive(): boolean {
    return this.value > 0;
  }

  public isNonNegative(): boolean {
    return this.value >= 0;
  }

  public add(other: Trokilines | number): Trokilines {
    const toAdd = typeof other === "number" ? other : other.value;
    return new Trokilines(this.value + toAdd);
  }

  public subtract(other: Trokilines | number): Trokilines {
    const toSub = typeof other === "number" ? other : other.value;
    return new Trokilines(this.value - toSub);
  }

  public isGreaterThanOrEqualTo(other: Trokilines | number): boolean {
    const comp = typeof other === "number" ? other : other.value;
    return this.value >= comp;
  }

  public equals(other: Trokilines): boolean {
    return this.value === other.value;
  }

  public toString(): string {
    return `${this.value} TL`;
  }
}
