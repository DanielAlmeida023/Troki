import {
  AttireColorEnum,
  AttireUpperEnum,
  PredefinedMeetingStatus,
} from "../../../shared/contracts/exchange-contracts.js";
import { DomainHttpException } from "../../../shared/contracts/error-contracts.js";

export interface AttireDTO {
  color: AttireColorEnum;
  upper: AttireUpperEnum;
}

export interface MeetingScheduleProps {
  id: string;
  escrowId: string;
  safePointId: string;
  scheduledAt: string;
  proposerId: string;
  buyerAttire?: AttireDTO;
  sellerAttire?: AttireDTO;
  buyerStatus: PredefinedMeetingStatus;
  sellerStatus: PredefinedMeetingStatus;
  isConfirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export class MeetingSchedule {
  public readonly id: string;
  public readonly escrowId: string;
  public safePointId: string;
  public scheduledAt: string;
  public readonly proposerId: string;
  public buyerAttire?: AttireDTO;
  public sellerAttire?: AttireDTO;
  public buyerStatus: PredefinedMeetingStatus;
  public sellerStatus: PredefinedMeetingStatus;
  public isConfirmed: boolean;
  public readonly createdAt: string;
  public updatedAt: string;

  constructor(props: MeetingScheduleProps) {
    this.id = props.id;
    this.escrowId = props.escrowId;
    this.safePointId = props.safePointId;
    this.scheduledAt = props.scheduledAt;
    this.proposerId = props.proposerId;
    this.buyerAttire = props.buyerAttire;
    this.sellerAttire = props.sellerAttire;
    this.buyerStatus = props.buyerStatus;
    this.sellerStatus = props.sellerStatus;
    this.isConfirmed = props.isConfirmed;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public setAttire(role: "BUYER" | "SELLER", attire: AttireDTO): void {
    if (!Object.values(AttireColorEnum).includes(attire.color)) {
      throw new DomainHttpException({
        status: 422,
        code: "ERR_INVALID_ATTIRE_COLOR",
        title: "Color de Vestimenta Inválido",
        detail: `El color "${attire.color}" no es parte del catálogo predefinido de vestimenta.`,
      });
    }

    if (!Object.values(AttireUpperEnum).includes(attire.upper)) {
      throw new DomainHttpException({
        status: 422,
        code: "ERR_INVALID_ATTIRE_UPPER",
        title: "Prenda de Vestimenta Inválida",
        detail: `La prenda "${attire.upper}" no es parte del catálogo predefinido de vestimenta.`,
      });
    }

    if (role === "BUYER") {
      this.buyerAttire = attire;
    } else {
      this.sellerAttire = attire;
    }
    this.updatedAt = new Date().toISOString();
  }

  public updateStatus(role: "BUYER" | "SELLER", status: PredefinedMeetingStatus): void {
    if (!Object.values(PredefinedMeetingStatus).includes(status)) {
      throw new DomainHttpException({
        status: 422,
        code: "ERR_INVALID_COORDINATION_STATUS",
        title: "Estado de Coordinación No Permitido",
        detail: `El estado "${status}" no pertenece al enum cerrado de coordinación presencial. No se permite texto libre.`,
      });
    }

    if (role === "BUYER") {
      this.buyerStatus = status;
    } else {
      this.sellerStatus = status;
    }
    this.updatedAt = new Date().toISOString();
  }

  public confirm(): void {
    this.isConfirmed = true;
    this.updatedAt = new Date().toISOString();
  }

  public toJSON(): MeetingScheduleProps {
    return {
      id: this.id,
      escrowId: this.escrowId,
      safePointId: this.safePointId,
      scheduledAt: this.scheduledAt,
      proposerId: this.proposerId,
      buyerAttire: this.buyerAttire,
      sellerAttire: this.sellerAttire,
      buyerStatus: this.buyerStatus,
      sellerStatus: this.sellerStatus,
      isConfirmed: this.isConfirmed,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
