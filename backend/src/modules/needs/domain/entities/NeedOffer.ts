import type { ItemCondition } from '../../../../shared/contracts/exchange-contracts.js';
import type { Specs } from '../../../../shared/contracts/marketplace-contracts.js';
export interface NeedOffer {
  id: string;
  need_id: string;
  seller_id: string;
  quantity_offered: number;
  condition: ItemCondition;
  specs: Specs;
  operational_checklist: { functional: true; safe: true; clean: true };
  unit_price_tl: number;
  is_solidarity_donation: boolean;
  status: 'PENDING' | 'ACCEPTED' | 'CANCELLED' | 'COMPLETED';
  created_at: Date;
}
export interface NeedCommitment {
  escrow_id: string;
  need_id: string;
  offer_id: string;
  quantity: number;
  status: 'COMMITTED' | 'CANCELLED' | 'COMPLETED';
  created_at: Date;
}
