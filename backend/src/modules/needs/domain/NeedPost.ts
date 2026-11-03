import { CategoryEnum } from "../../../shared/contracts/exchange-contracts.js";

export interface NeedPostProps {
  id: string;
  studentId: string;
  title: string;
  description: string;
  category: CategoryEnum;
  maxBudgetTL: number;
  quantityNeeded: number;
  urgencyDays: number;
  isActive: boolean;
  expiresAt: string; // 60 days
  createdAt: string;
  updatedAt: string;
}

export class NeedPost {
  public readonly id: string;
  public readonly studentId: string;
  public title: string;
  public description: string;
  public category: CategoryEnum;
  public maxBudgetTL: number;
  public quantityNeeded: number;
  public urgencyDays: number;
  public isActive: boolean;
  public expiresAt: string;
  public readonly createdAt: string;
  public updatedAt: string;

  constructor(props: NeedPostProps) {
    this.id = props.id;
    this.studentId = props.studentId;
    this.title = props.title;
    this.description = props.description;
    this.category = props.category;
    this.maxBudgetTL = props.maxBudgetTL;
    this.quantityNeeded = props.quantityNeeded;
    this.urgencyDays = props.urgencyDays;
    this.isActive = props.isActive;
    this.expiresAt = props.expiresAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public static calculateExpiration60Days(now = new Date()): string {
    const expires = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    return expires.toISOString();
  }
}
