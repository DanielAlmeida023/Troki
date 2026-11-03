import type { CategoryEnum } from '../../../../shared/contracts/exchange-contracts.js';
import type { Specs } from '../../../../shared/contracts/marketplace-contracts.js';
export interface Need {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: CategoryEnum;
  specs: Specs;
  preferred_safe_point: string;
  quantity_needed: number;
  quantity_pending: number;
  quantity_committed: number;
  quantity_received: number;
  status: 'OPEN' | 'FULFILLED' | 'EXPIRED';
  created_at: Date;
  expires_at: Date;
}
