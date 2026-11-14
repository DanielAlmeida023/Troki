import type {
  CategoryEnum,
  ItemCondition,
} from '../../../../shared/contracts/exchange-contracts.js';
import type { Specs } from '../../../../shared/contracts/marketplace-contracts.js';
export interface Item {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: CategoryEnum;
  condition: ItemCondition;
  specs: Specs;
  operational_checklist: { functional: true; safe: true; clean: true };
  unit_price_tl: number;
  is_solidarity_donation: boolean;
  preferred_safe_point: string;
  quantity_total: number;
  quantity_available: number;
  quantity_reserved: number;
  quantity_delivered: number;
  status: 'ACTIVE' | 'PAUSED' | 'EXPIRED';
  created_at: Date;
  last_activity_at: Date;
  expires_at: Date;
  image_ids: string[];
  has_orders?: boolean;
}
