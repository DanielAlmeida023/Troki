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
  }

  public getStatus(): EscrowStatus {
    return this.status;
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
        EscrowStatus.EXPIRED_72H,
        EscrowStatus.DISPUTED,
      ],
      [EscrowStatus.MEETING_SCHEDULED]: [
        EscrowStatus.CHECKED_IN_ONE,
        EscrowStatus.CHECKED_IN_BOTH,
        EscrowStatus.CANCELLED_FREE,
        EscrowStatus.CANCELLED_LATE,
        EscrowStatus.CANCELLED_NO_SHOW,
        EscrowStatus.EXPIRED_72H,
        EscrowStatus.DISPUTED,
      ],
      [EscrowStatus.CHECKED_IN_ONE]: [
        EscrowStatus.CHECKED_IN_BOTH,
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
      [EscrowStatus.EXPIRED_72H]: [],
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
    };
  }
}
