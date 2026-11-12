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
  avatarUrl?: string;
  studentCode?: string;
  role?: string;
}

export interface Item {
  id: string;
  title: string;
  description: string;
  category: CategoryCode;
  condition: ItemCondition;
  priceTL: number;
  imageUrl: string;
  sellerName: string;
  sellerId: string;
  status: 'DISPONIBLE' | 'EN_CUSTODIA' | 'INTERCAMBIADO';
  tags?: string[];
  createdAt?: string;
  isSolidarityDonation?: boolean;
}

export interface SafePoint {
  id: string;
  name: string;
  zone: string;
  latitude: number;
  longitude: number;
  totemQrStaticSecret?: string;
}

export interface WalletTransaction {
  id: string;
  type: 'SEED_BONUS' | 'ESCROW_LOCK' | 'ESCROW_RELEASE' | 'DONATION_REWARD' | 'REFUND';
  amountTL: number;
  description: string;
  timestamp: string;
  referenceId?: string;
}

export interface WalletState {
  availableTL: number;
  lockedTL: number;
  totalTL: number;
  transactions: WalletTransaction[];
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
  buyerAttire?: { upper: string; color: string };
  sellerAttire?: { upper: string; color: string };
  buyerStatus: string;
  sellerStatus: string;
  isConfirmed: boolean;
  qrToken?: string;
  fallbackCode?: string;
  expiresAt?: string;
}

export interface NeedPost {
  id: string;
  title: string;
  description: string;
  category: CategoryCode;
  maxBudgetTL: number;
  creatorName: string;
  urgency: 'ALTA' | 'MEDIA' | 'BAJA';
  createdAt: string;
  offersCount: number;
}
