import { DomainHttpException, InsufficientBalanceException } from "../../../shared/contracts/error-contracts.js";
import { Trokilines } from "./Trokilines.js";

export interface WalletProps {
  id: string;
  userId: string;
  balanceAvailable: number;
  balanceLocked: number;
  seedClaimed: boolean;
  createdAt: string;
  updatedAt: string;
}

export class Wallet {
  public readonly id: string;
  public readonly userId: string;
  private balanceAvailable: Trokilines;
  private balanceLocked: Trokilines;
  private seedClaimed: boolean;
  public readonly createdAt: string;
  public updatedAt: string;

  constructor(props: WalletProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.balanceAvailable = Trokilines.of(props.balanceAvailable);
    this.balanceLocked = Trokilines.of(props.balanceLocked);
    this.seedClaimed = props.seedClaimed;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public getAvailable(): Trokilines {
    return this.balanceAvailable;
  }

  public getLocked(): Trokilines {
    return this.balanceLocked;
  }

  public getTotal(): Trokilines {
    return this.balanceAvailable.add(this.balanceLocked);
  }

  public isSeedClaimed(): boolean {
    return this.seedClaimed;
  }

  public markSeedClaimed(): void {
    if (this.seedClaimed) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_SEED_ALREADY_CLAIMED",
        title: "Bono Semilla ya otorgado",
        detail: "El usuario ya ha recibido su bono inicial de 50 Trokilines.",
      });
    }
    this.seedClaimed = true;
    this.creditAvailable(Trokilines.of(50));
  }

  public lockFunds(amount: Trokilines): void {
    if (!amount.isPositive()) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_INVALID_AMOUNT",
        title: "Monto Inválido",
        detail: "El monto a retener debe ser mayor que cero.",
      });
    }

    if (!this.balanceAvailable.isGreaterThanOrEqualTo(amount)) {
      throw new InsufficientBalanceException(
        this.balanceAvailable.getAmount(),
        amount.getAmount()
      );
    }

    this.balanceAvailable = this.balanceAvailable.subtract(amount);
    this.balanceLocked = this.balanceLocked.add(amount);
    this.updatedAt = new Date().toISOString();
  }

  public unlockFunds(amount: Trokilines): void {
    if (!amount.isPositive()) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_INVALID_AMOUNT",
        title: "Monto Inválido",
        detail: "El monto a liberar debe ser mayor que cero.",
      });
    }

    if (!this.balanceLocked.isGreaterThanOrEqualTo(amount)) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_EXCESSIVE_RELEASE",
        title: "Liberación Excesiva",
        detail: `No se pueden liberar ${amount.getAmount()} TL porque sólo hay ${this.balanceLocked.getAmount()} TL retenidos.`,
      });
    }

    this.balanceLocked = this.balanceLocked.subtract(amount);
    this.balanceAvailable = this.balanceAvailable.add(amount);
    this.updatedAt = new Date().toISOString();
  }

  public debitLocked(amount: Trokilines): void {
    if (!this.balanceLocked.isGreaterThanOrEqualTo(amount)) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_INSUFFICIENT_LOCKED_FUNDS",
        title: "Fondos en Custodia Insuficientes",
        detail: `No se pueden debitar ${amount.getAmount()} TL de custodia. Saldo retenido: ${this.balanceLocked.getAmount()} TL.`,
      });
    }

    this.balanceLocked = this.balanceLocked.subtract(amount);
    this.updatedAt = new Date().toISOString();
  }

  public debitAvailable(amount: Trokilines): void {
    if (!this.balanceAvailable.isGreaterThanOrEqualTo(amount)) {
      throw new InsufficientBalanceException(
        this.balanceAvailable.getAmount(),
        amount.getAmount()
      );
    }

    this.balanceAvailable = this.balanceAvailable.subtract(amount);
    this.updatedAt = new Date().toISOString();
  }

  public creditAvailable(amount: Trokilines): void {
    if (!amount.isPositive()) {
      throw new DomainHttpException({
        status: 400,
        code: "ERR_INVALID_AMOUNT",
        title: "Monto Inválido",
        detail: "El monto a acreditar debe ser mayor que cero.",
      });
    }

    this.balanceAvailable = this.balanceAvailable.add(amount);
    this.updatedAt = new Date().toISOString();
  }

  public applyPenalty(amount: Trokilines): void {
    // Penalty can reduce available balance, SRS states penalties deduct from user wallet
    // Even if it drops below zero or to 0 (minimum 0 TL or debt)
    const deduction = amount.getAmount();
    const current = this.balanceAvailable.getAmount();
    const newBal = Math.max(0, current - deduction);
    this.balanceAvailable = Trokilines.of(newBal);
    this.updatedAt = new Date().toISOString();
  }

  public toJSON(): WalletProps {
    return {
      id: this.id,
      userId: this.userId,
      balanceAvailable: this.balanceAvailable.getAmount(),
      balanceLocked: this.balanceLocked.getAmount(),
      seedClaimed: this.seedClaimed,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
