import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";
import { DomainHttpException } from "../../../shared/contracts/error-contracts.js";

export interface EscrowContractProps {
  id: string;
  buyerId: string;
  sellerId: string;
  itemId?: string;
  needId?: string;
  offerId?: string;
  quantityCommitted: number;
  unitPriceTL: number;
  totalAmountTL: number;
  isSolidarityDonation: boolean;
  status: EscrowStatus;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  meetingId?: string;
  checkedInBuyerAt?: string;
  checkedInSellerAt?: string;
  fallbackCode?: string;
}

export class EscrowContract {
  public readonly id: string;
  public readonly buyerId: string;
  public readonly sellerId: string;
  public readonly itemId?: string;
  public readonly needId?: string;
  public readonly offerId?: string;
  public readonly quantityCommitted: number;
  public readonly unitPriceTL: number;
  public readonly totalAmountTL: number;
  public readonly isSolidarityDonation: boolean;
  private status: EscrowStatus;
  public readonly expiresAt: string;
  public readonly createdAt: string;
  public updatedAt: string;
  public meetingId?: string;
  public checkedInBuyerAt?: string;
  public checkedInSellerAt?: string;
  public fallbackCode?: string;

  constructor(props: EscrowContractProps) {
    this.id = props.id;
    this.buyerId = props.buyerId;
    this.sellerId = props.sellerId;
    this.itemId = props.itemId;
    this.needId = props.needId;
    this.offerId = props.offerId;
    this.quantityCommitted = props.quantityCommitted;
    this.unitPriceTL = props.unitPriceTL;
    this.totalAmountTL = props.totalAmountTL;
    this.isSolidarityDonation = props.isSolidarityDonation;
    this.status = props.status;
    this.expiresAt = props.expiresAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.meetingId = props.meetingId;
    this.checkedInBuyerAt = props.checkedInBuyerAt;
    this.checkedInSellerAt = props.checkedInSellerAt;
    this.fallbackCode = props.fallbackCode;
  }

  public getStatus(): EscrowStatus {
    return this.status;
  }

  public recordPartyCheckin(
    role: "BUYER" | "SELLER",
    timestamp = new Date().toISOString(),
  ): { newStatus: EscrowStatus; checkedInParties: number } {
    if (role === "BUYER") {
      if (this.checkedInBuyerAt) {
        throw new DomainHttpException({
          status: 409,
          code: "ERR_ALREADY_CHECKED_IN",
          title: "Check-In Duplicado",
          detail: "El comprador ya registró su check-in presencial en el tótem para este intercambio.",
        });
      }
      this.checkedInBuyerAt = timestamp;
    } else {
      if (this.checkedInSellerAt) {
        throw new DomainHttpException({
          status: 409,
          code: "ERR_ALREADY_CHECKED_IN",
          title: "Check-In Duplicado",
          detail: "El vendedor ya registró su check-in presencial en el tótem para este intercambio.",
        });
      }
      this.checkedInSellerAt = timestamp;
    }

    const bothCheckedIn = Boolean(this.checkedInBuyerAt && this.checkedInSellerAt);
    const targetStatus = bothCheckedIn
      ? EscrowStatus.CHECKED_IN_BOTH
      : EscrowStatus.CHECKED_IN_ONE;

    if (this.status !== targetStatus) {
      this.updateStatus(targetStatus);
    } else {
      this.updatedAt = timestamp;
    }

    return {
      newStatus: this.status,
      checkedInParties: bothCheckedIn ? 2 : 1,
    };
  }

  public updateStatus(newStatus: EscrowStatus): void {
    this.validateTransition(this.status, newStatus);
    this.status = newStatus;
    this.updatedAt = new Date().toISOString();
  }

  private validateTransition(current: EscrowStatus, next: EscrowStatus): void {
    const validTransitions: Record<EscrowStatus, EscrowStatus[]> = {
      [EscrowStatus.LOCKED_72H]: [
        EscrowStatus.MEETING_SCHEDULED,
        EscrowStatus.CANCELLED_FREE,
        EscrowStatus.EXPIRED,
        EscrowStatus.DISPUTED,
      ],
      [EscrowStatus.MEETING_SCHEDULED]: [
        EscrowStatus.CHECKED_IN_ONE,
        EscrowStatus.CHECKED_IN_BOTH,
        EscrowStatus.COMPLETED,
        EscrowStatus.REJECTED_PHYSICAL,
        EscrowStatus.CANCELLED_FREE,
        EscrowStatus.CANCELLED_LATE,
        EscrowStatus.CANCELLED_NO_SHOW,
        EscrowStatus.EXPIRED,
        EscrowStatus.DISPUTED,
      ],
      [EscrowStatus.CHECKED_IN_ONE]: [
        EscrowStatus.CHECKED_IN_BOTH,
        EscrowStatus.COMPLETED,
        EscrowStatus.REJECTED_PHYSICAL,
        EscrowStatus.CANCELLED_NO_SHOW,
        EscrowStatus.DISPUTED,
      ],
      [EscrowStatus.CHECKED_IN_BOTH]: [
        EscrowStatus.COMPLETED,
        EscrowStatus.REJECTED_PHYSICAL,
        EscrowStatus.DISPUTED,
      ],
      [EscrowStatus.COMPLETED]: [],
      [EscrowStatus.CANCELLED_FREE]: [],
      [EscrowStatus.CANCELLED_LATE]: [],
      [EscrowStatus.CANCELLED_NO_SHOW]: [],
      [EscrowStatus.EXPIRED]: [],
      [EscrowStatus.REJECTED_PHYSICAL]: [],
      [EscrowStatus.DISPUTED]: [
        EscrowStatus.COMPLETED,
        EscrowStatus.CANCELLED_FREE,
      ],
    };

    const allowed = validTransitions[current] ?? [];
    if (!allowed.includes(next)) {
      throw new DomainHttpException({
        status: 409,
        code: "ERR_INVALID_ESCROW_TRANSITION",
        title: "Transición de Estado No Permitida",
        detail: `No se puede cambiar el contrato de custodia desde ${current} hacia ${next}.`,
      });
    }
  }

  public isExpired(now = new Date()): boolean {
    return new Date(this.expiresAt).getTime() <= now.getTime();
  }

  public toJSON(): EscrowContractProps {
    return {
      id: this.id,
      buyerId: this.buyerId,
      sellerId: this.sellerId,
      itemId: this.itemId,
      needId: this.needId,
      offerId: this.offerId,
      quantityCommitted: this.quantityCommitted,
      unitPriceTL: this.unitPriceTL,
      totalAmountTL: this.totalAmountTL,
      isSolidarityDonation: this.isSolidarityDonation,
      status: this.status,
      expiresAt: this.expiresAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      meetingId: this.meetingId,
      checkedInBuyerAt: this.checkedInBuyerAt,
      checkedInSellerAt: this.checkedInSellerAt,
      fallbackCode: this.fallbackCode,
    };
  }
}
