export type ScreenView =
  | 'splash'
  | 'login'
  | 'home'
  | 'swipe'
  | 'product_detail'
  | 'coordination'
  | 'saved_items'
  | 'profile'
  | 'wallet'
  | 'donate'
  | 'needs'
  | 'verification'
  | 'impact';

export type CategoryCode =
  | 'BATAS'
  | 'LIBROS'
  | 'CALCULADORAS'
  | 'DIBUJO'
  | 'MAQUETAS'
  | 'ACCESORIOS';

export type ItemCondition = 'EXCELENTE' | 'BUENO' | 'FUNCIONAL';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  isFreshman: boolean;
  role: string;
}

export interface Item {
  id: string;
  title: string;
  description: string;
  category: CategoryCode;
  condition: ItemCondition;
  priceTL: number;
  imageUrl: string;
  imageIds: string[];
  sellerName: string;
  sellerId: string;
  preferredSafePoint: string;
  quantityAvailable: number;
  quantityReserved?: number;
  quantityDelivered?: number;
  hasOrders?: boolean;
  status: 'ACTIVE' | 'PAUSED' | 'EXPIRED';
  specs: Record<string, any>;
  isSolidarityDonation: boolean;
  expiresAt?: string;
}

export interface SafePoint {
  id: string;
  code: string;
  name: string;
  zone: string;
  latitude: number;
  longitude: number;
  totemQrStaticSecret: string;
}

export interface WalletTransaction {
  id: string;
  type: string;
  amountTL: number;
  balanceAfter: number;
  description: string;
  timestamp: string;
  referenceId?: string;
  currentHash?: string;
  previousHash?: string;
}

export interface WalletState {
  availableTL: number;
  lockedTL: number;
  totalTL: number;
  seedClaimed: boolean;
  transactions: WalletTransaction[];
}

export interface EscrowRecord {
  id: string;
  itemId?: string;
  needId?: string;
  offerId?: string;
  buyerId: string;
  sellerId: string;
  amountTL: number;
  status: string;
  expiresAt: string;
  buyerCheckinAt?: string | null;
  sellerCheckinAt?: string | null;
  createdAt: string;
}

export interface MeetingCoordination {
  id: string;
  escrowId: string;
  itemId: string;
  itemTitle: string;
  itemPriceTL: number;
  itemImageUrl: string;
  safePointId: string;
  safePointName: string;
  scheduledAt: string;
  buyerAttire?: { upper: string; color: string; accessory?: string };
  sellerAttire?: { upper: string; color: string; accessory?: string };
  buyerStatus: string;
  sellerStatus: string;
  isConfirmed: boolean;
  qrToken?: string;
  fallbackCode?: string;
  expiresAt?: string;
  buyerCheckinAt?: string | null;
  sellerCheckinAt?: string | null;
  buyerId?: string;
  sellerId?: string;
  escrowStatus?: string;
}

export interface NeedOfferRecord {
  id: string;
  need_id: string;
  seller_id: string;
  sellerName?: string;
  quantity_offered: number;
  condition: ItemCondition;
  specs: Record<string, any>;
  unit_price_tl: number;
  is_solidarity_donation: boolean;
  status: 'PENDING' | 'ACCEPTED' | 'CANCELLED' | 'COMPLETED';
  created_at: string;
}

export interface NeedPost {
  id: string;
  ownerId: string;
  creatorName: string;
  title: string;
  description: string;
  category: CategoryCode;
  specs: Record<string, any>;
  preferredSafePoint: string;
  quantityNeeded: number;
  quantityPending: number;
  status?: string;
  expiresAt: string;
}

export interface ExchangeActivity {
  completedExchanges: number;
  deliveries: number;
  receipts: number;
  donations: number;
  participants: number;
}

export interface ImpactMetrics {
  userId: string;
  totalCompletedExchanges: number;
  totalDonationsGiven: number;
  totalCo2SavedKg: number;
  totalWaterSavedLiters: number;
  totalWasteDivertedKg: number;
  totalEconomicSavingsPen: number;
  currentLevel: string;
  badges: string[];
  eligibleForCertificate: boolean;
}

export interface KioskMetrics {
  campusTotalExchanges: number;
  campusCo2SavedKg: number;
  campusWaterSavedLiters: number;
  campusWasteDivertedKg: number;
  campusEconomicSavingsPen: number;
  topCategories: Array<{ category: string; count: number }>;
  lastUpdated: string;
}
