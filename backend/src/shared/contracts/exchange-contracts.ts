import { z } from 'zod';

// --- DOMAIN ENUMS ---
export enum CategoryEnum {
  BATAS = 'BATAS',
  LIBROS = 'LIBROS',
  CALCULADORAS = 'CALCULADORAS',
  DIBUJO = 'DIBUJO',
  MAQUETAS = 'MAQUETAS',
  ACCESORIOS = 'ACCESORIOS',
}

export enum ItemCondition {
  EXCELENTE = 'EXCELENTE',
  BUENO = 'BUENO',
  FUNCIONAL = 'FUNCIONAL',
}

export enum EscrowStatus {
  LOCKED_72H = 'LOCKED_72H',
  MEETING_SCHEDULED = 'MEETING_SCHEDULED',
  CHECKED_IN_ONE = 'CHECKED_IN_ONE',
  CHECKED_IN_BOTH = 'CHECKED_IN_BOTH',
  COMPLETED = 'COMPLETED',
  CANCELLED_FREE = 'CANCELLED_FREE',
  CANCELLED_LATE = 'CANCELLED_LATE',
  CANCELLED_NO_SHOW = 'CANCELLED_NO_SHOW',
  EXPIRED = 'EXPIRED',
  REJECTED_PHYSICAL = 'REJECTED_PHYSICAL',
  DISPUTED = 'DISPUTED',
}

export enum PredefinedMeetingStatus {
  INITIAL = 'INITIAL',
  STATUS_ON_WAY = 'STATUS_ON_WAY',
  STATUS_AT_TOTEM = 'STATUS_AT_TOTEM',
  STATUS_DELAY_5M = 'STATUS_DELAY_5M',
  STATUS_WAITING_INSPECTION = 'STATUS_WAITING_INSPECTION',
}

export enum AttireColorEnum {
  AZUL = 'AZUL',
  NEGRO = 'NEGRO',
  BLANCO = 'BLANCO',
  ROJO = 'ROJO',
  VERDE = 'VERDE',
  GRIS = 'GRIS',
}

export enum AttireUpperEnum {
  CASACA = 'CASACA',
  POLERA = 'POLERA',
  POLO = 'POLO',
  CAMISA = 'CAMISA',
  CHOMPA = 'CHOMPA',
}

// --- DTO SCHEMAS ---

export const RequestItemEscrowSchema = z
  .object({
    itemId: z.string().uuid(),
    buyerId: z.string().uuid(),
    requestedQuantity: z.number().int().positive().optional().default(1),
    unitPriceTL: z.number().int().min(0).max(150).optional(),
    priceTL: z.number().optional(),
    isSolidarityDonation: z.boolean().optional(),
    isSolidarity: z.boolean().optional(),
  })
  .transform((data) => ({
    itemId: data.itemId,
    buyerId: data.buyerId,
    requestedQuantity: data.requestedQuantity ?? 1,
    unitPriceTL:
      data.unitPriceTL !== undefined
        ? data.unitPriceTL
        : data.priceTL !== undefined
          ? Math.round(data.priceTL)
          : undefined,
    isSolidarityDonation: data.isSolidarityDonation ?? data.isSolidarity ?? false,
  }));
export type RequestItemEscrowDTO = z.input<typeof RequestItemEscrowSchema>;
export type RequestItemEscrowOutputDTO = z.output<typeof RequestItemEscrowSchema>;

export const AcceptNeedOfferEscrowSchema = z.object({
  needId: z.string().uuid(),
  offerId: z.string().uuid(),
  buyerId: z.string().uuid(),
  sellerId: z.string().uuid(),
  acceptedQuantity: z.number().int().positive(),
  unitPriceTL: z.number().int().min(0).max(150),
  isSolidarityDonation: z.boolean(),
});
export type AcceptNeedOfferEscrowDTO = z.infer<typeof AcceptNeedOfferEscrowSchema>;

export interface EscrowCreationResult {
  success: boolean;
  escrowId?: string;
  status: EscrowStatus | 'WAITLIST_QUEUED';
  queuePosition?: number;
  quantityCommitted?: number;
  totalTL?: number;
  expiresAt?: string;
  message?: string;
  errorMessage?: string;
}

// --- SHARED CONTRACTS ---

export interface IEscrowServiceContract {
  createFromItemRequest(dto: RequestItemEscrowDTO): Promise<EscrowCreationResult>;
  createFromNeedOffer(dto: AcceptNeedOfferEscrowDTO): Promise<EscrowCreationResult>;
  getEscrowState(escrowId: string): Promise<{ status: EscrowStatus; meetingScheduled: boolean }>;
}

export interface IWalletServiceContract {
  getAvailableBalance(
    userId: string,
  ): Promise<{ availableTL: number; lockedTL: number; totalTL?: number }>;
}

export interface IItemStockReaderContract {
  checkStockAvailability(
    itemId: string,
    requestedQty: number,
  ): Promise<{ isAvailable: boolean; currentStock: number }>;
  restoreStockOnCancellation(itemId: string, releasedQty: number): Promise<void>;
  reserveStock?(itemId: string, requestedQty: number): Promise<boolean>;
  completeReservedStock?(itemId: string, completedQty: number): Promise<void>;
  isUserFreshman?(userId: string): Promise<boolean | undefined>;
  getItemDetails?(itemId: string): Promise<{
    id: string;
    sellerId: string;
    title: string;
    category: CategoryEnum;
    unitPriceTL: number;
    isSolidarityDonation: boolean;
    quantityAvailable: number;
  } | null>;
}
