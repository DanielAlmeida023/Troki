export interface NeedOfferProps {
  id: string;
  needId: string;
  donorId: string;
  offeredQuantity: number;
  unitPriceTL: number;
  isSolidarityDonation: boolean;
  notes?: string;
  status: "OFFERED" | "ACCEPTED" | "REJECTED";
  createdAt: string;
}

export class NeedOffer {
  public readonly id: string;
  public readonly needId: string;
  public readonly donorId: string;
  public offeredQuantity: number;
  public unitPriceTL: number;
  public isSolidarityDonation: boolean;
  public notes?: string;
  public status: "OFFERED" | "ACCEPTED" | "REJECTED";
  public readonly createdAt: string;

  constructor(props: NeedOfferProps) {
    this.id = props.id;
    this.needId = props.needId;
    this.donorId = props.donorId;
    this.offeredQuantity = props.offeredQuantity;
    this.unitPriceTL = props.unitPriceTL;
    this.isSolidarityDonation = props.isSolidarityDonation;
    this.notes = props.notes;
    this.status = props.status;
    this.createdAt = props.createdAt;
  }
}
