import { CategoryEnum, ItemCondition } from "../../../shared/contracts/exchange-contracts.js";

export interface CatalogItemProps {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  category: CategoryEnum;
  condition: ItemCondition;
  unitPriceTL: number;
  isSolidarityDonation: boolean;
  quantityAvailable: number;
  initialQuantity: number;
  photoUrls: string[];
  expiresAt: string; // 60 days duration
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export class CatalogItem {
  public readonly id: string;
  public readonly sellerId: string;
  public title: string;
  public description: string;
  public category: CategoryEnum;
  public condition: ItemCondition;
  public unitPriceTL: number;
  public isSolidarityDonation: boolean;
  public quantityAvailable: number;
  public readonly initialQuantity: number;
  public photoUrls: string[];
  public expiresAt: string;
  public isActive: boolean;
  public readonly createdAt: string;
  public updatedAt: string;

  constructor(props: CatalogItemProps) {
    this.id = props.id;
    this.sellerId = props.sellerId;
    this.title = props.title;
    this.description = props.description;
    this.category = props.category;
    this.condition = props.condition;
    this.unitPriceTL = props.unitPriceTL;
    this.isSolidarityDonation = props.isSolidarityDonation;
    this.quantityAvailable = props.quantityAvailable;
    this.initialQuantity = props.initialQuantity;
    this.photoUrls = props.photoUrls;
    this.expiresAt = props.expiresAt;
    this.isActive = props.isActive;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public static calculateExpiration60Days(now = new Date()): string {
    const expires = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    return expires.toISOString();
  }
}
