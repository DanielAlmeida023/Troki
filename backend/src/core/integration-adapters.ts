import { randomUUID } from 'node:crypto';
import {
  EscrowStatus,
  CategoryEnum,
  type AcceptNeedOfferEscrowDTO,
  type EscrowCreationResult,
  type IEscrowServiceContract,
  type IWalletServiceContract,
  type RequestItemEscrowDTO,
} from '../shared/contracts/exchange-contracts.js';
import { AppError } from '../shared/contracts/error-contracts.js';
import type { ITransactionalEscrowPort } from '../shared/contracts/integration-contracts.js';
import type { IUnitOfWork, SqlClient } from '../shared/db/unit-of-work.js';
import type { CatalogManagementService } from '../modules/catalog/CatalogManagementService.js';
import type { NeedsManagementService } from '../modules/needs/NeedsManagementService.js';

export interface WalletBalanceDTO {
  availableTL: number;
  lockedTL: number;
  totalTL?: number;
}

const unavailableWallet = () =>
  new AppError(
    503,
    'WALLET_NOT_CONFIGURED',
    'El adaptador de billetera de Dev 2 aún no está conectado.',
  );

const unavailableEscrow = () =>
  new AppError(
    503,
    'ESCROW_NOT_CONFIGURED',
    'El adaptador transaccional de custodia de Dev 2 aún no está conectado.',
  );

export class UnavailableWalletService implements IWalletServiceContract {
  async getAvailableBalance(): Promise<WalletBalanceDTO> {
    throw unavailableWallet();
  }
}
export { UnavailableWalletService as UnavailableWallet };

export class MockWalletService implements IWalletServiceContract {
  constructor(private readonly availableTL = 50) {}
  async getAvailableBalance(): Promise<WalletBalanceDTO> {
    return { availableTL: this.availableTL, lockedTL: 0 };
  }
}

export class UnavailableEscrowService implements IEscrowServiceContract, ITransactionalEscrowPort {
  forTransaction(_tx: SqlClient): IEscrowServiceContract {
    return this;
  }
  async createFromItemRequest(_dto: RequestItemEscrowDTO): Promise<EscrowCreationResult> {
    throw unavailableEscrow();
  }
  async createFromNeedOffer(_dto: AcceptNeedOfferEscrowDTO): Promise<EscrowCreationResult> {
    throw unavailableEscrow();
  }
  async getEscrowState(_escrowId: string): Promise<{ status: EscrowStatus; meetingScheduled: boolean }> {
    throw unavailableEscrow();
  }
}
export { UnavailableEscrowService as UnavailableEscrow };

export class MockEscrowService implements IEscrowServiceContract, ITransactionalEscrowPort {
  readonly states = new Map<string, { status: EscrowStatus; meetingScheduled: boolean }>();
  forTransaction(_tx: SqlClient): IEscrowServiceContract {
    return this;
  }
  async createFromItemRequest(_dto?: RequestItemEscrowDTO): Promise<EscrowCreationResult> {
    const escrowId = randomUUID();
    this.states.set(escrowId, { status: EscrowStatus.LOCKED_72H, meetingScheduled: false });
    return { success: true, escrowId, status: EscrowStatus.LOCKED_72H };
  }
  async createFromNeedOffer(_dto?: AcceptNeedOfferEscrowDTO): Promise<EscrowCreationResult> {
    const escrowId = randomUUID();
    this.states.set(escrowId, { status: EscrowStatus.LOCKED_72H, meetingScheduled: false });
    return { success: true, escrowId, status: EscrowStatus.LOCKED_72H };
  }
  async getEscrowState(escrowId: string) {
    return (
      this.states.get(escrowId) ?? { status: EscrowStatus.LOCKED_72H, meetingScheduled: false }
    );
  }
}

// ============================================================================
// Dev 2 -> Dev 1 Adapters (Catálogo y Necesidades)
// ============================================================================

export interface CatalogItemInfo {
  id: string;
  sellerId: string;
  title: string;
  category: CategoryEnum;
  unitPriceTL: number;
  isSolidarityDonation: boolean;
  quantityAvailable: number;
}

export interface IItemStockReader {
  checkStockAvailability(
    itemId: string,
    requestedQty: number,
  ): Promise<{ isAvailable: boolean; currentStock: number }>;
  reserveStock(itemId: string, quantityToReserve: number): Promise<boolean>;
  restoreStockOnCancellation(itemId: string, quantityToRestore: number): Promise<void>;
  getItemDetails(itemId: string): Promise<CatalogItemInfo | null>;
  completeReservedStock?(itemId: string, quantityToComplete: number): Promise<void>;
  isUserFreshman?(userId: string): Promise<boolean | undefined>;
}

export interface INeedSettlementPort {
  settleNeedEscrow(escrowId: string, outcome: 'COMPLETED' | 'CANCELLED'): Promise<void>;
  getNeedMetadata?(needId: string): Promise<{
    category: CategoryEnum;
    buyerIsFreshman?: boolean;
  } | null>;
}

export class InMemoryItemStockAdapter implements IItemStockReader {
  private items = new Map<string, CatalogItemInfo>();
  private userFreshmanFlags = new Map<string, boolean>();

  public addItem(item: CatalogItemInfo): void {
    this.items.set(item.id, { ...item });
  }

  public setUserFreshman(userId: string, isFreshman: boolean): void {
    this.userFreshmanFlags.set(userId, isFreshman);
  }

  public async isUserFreshman(userId: string): Promise<boolean | undefined> {
    return this.userFreshmanFlags.get(userId);
  }

  public async getItemDetails(itemId: string): Promise<CatalogItemInfo | null> {
    return this.items.get(itemId) ?? null;
  }

  public async checkStockAvailability(
    itemId: string,
    requestedQty: number,
  ): Promise<{ isAvailable: boolean; currentStock: number }> {
    const item = this.items.get(itemId);
    if (!item) {
      return { isAvailable: false, currentStock: 0 };
    }
    return {
      isAvailable: item.quantityAvailable >= requestedQty,
      currentStock: item.quantityAvailable,
    };
  }

  public async reserveStock(itemId: string, quantityToReserve: number): Promise<boolean> {
    const item = this.items.get(itemId);
    if (!item || item.quantityAvailable < quantityToReserve) {
      return false;
    }
    item.quantityAvailable -= quantityToReserve;
    return true;
  }

  public async restoreStockOnCancellation(itemId: string, quantityToRestore: number): Promise<void> {
    const item = this.items.get(itemId);
    if (item) {
      item.quantityAvailable += quantityToRestore;
    }
  }

  public async completeReservedStock(_itemId: string, _quantityToComplete: number): Promise<void> {
    // In-memory adapter already deducted quantityAvailable on reserveStock.
  }

  public clear(): void {
    this.items.clear();
    this.userFreshmanFlags.clear();
  }
}

export class PostgresCatalogStockAdapter implements IItemStockReader {
  private fallbackMemory = new InMemoryItemStockAdapter();

  constructor(
    private readonly db: IUnitOfWork,
    private readonly catalog: CatalogManagementService,
  ) {}

  public addItem(item: CatalogItemInfo): void {
    this.fallbackMemory.addItem(item);
  }

  public setUserFreshman(userId: string, isFreshman: boolean): void {
    this.fallbackMemory.setUserFreshman(userId, isFreshman);
  }

  public async isUserFreshman(userId: string): Promise<boolean | undefined> {
    const mem = await this.fallbackMemory.isUserFreshman(userId);
    if (mem !== undefined) return mem;
    return this.db.run({ system: true }, async (tx) => {
      const res = await tx.query<{ is_freshman: boolean }>(
        'SELECT is_freshman FROM users WHERE id = $1',
        [userId],
      );
      return res.rows[0]?.is_freshman;
    });
  }

  public async getItemDetails(itemId: string): Promise<CatalogItemInfo | null> {
    const mem = await this.fallbackMemory.getItemDetails(itemId);
    if (mem) return mem;
    return this.db.run({ system: true }, async (tx) => {
      const res = await tx.query<{
        id: string;
        owner_id: string;
        title: string;
        category: CategoryEnum;
        unit_price_tl: number;
        is_solidarity_donation: boolean;
        quantity_available: number;
        status: string;
      }>(
        `SELECT id, owner_id, title, category, unit_price_tl, is_solidarity_donation, quantity_available, status
         FROM items WHERE id = $1`,
        [itemId],
      );
      const row = res.rows[0];
      if (!row) return null;
      return {
        id: row.id,
        sellerId: row.owner_id,
        title: row.title,
        category: row.category,
        unitPriceTL: row.unit_price_tl,
        isSolidarityDonation: row.is_solidarity_donation,
        quantityAvailable: row.quantity_available,
      };
    });
  }

  public async checkStockAvailability(
    itemId: string,
    requestedQty: number,
  ): Promise<{ isAvailable: boolean; currentStock: number }> {
    const mem = await this.fallbackMemory.getItemDetails(itemId);
    if (mem) return this.fallbackMemory.checkStockAvailability(itemId, requestedQty);
    return this.catalog.checkStockAvailability(itemId, requestedQty);
  }

  public async reserveStock(itemId: string, quantityToReserve: number): Promise<boolean> {
    const mem = await this.fallbackMemory.getItemDetails(itemId);
    if (mem) return this.fallbackMemory.reserveStock(itemId, quantityToReserve);
    await this.db.run({ system: true }, (tx) =>
      this.catalog.reserveInTransaction(tx, itemId, quantityToReserve),
    );
    return true;
  }

  public async restoreStockOnCancellation(itemId: string, quantityToRestore: number): Promise<void> {
    const mem = await this.fallbackMemory.getItemDetails(itemId);
    if (mem) {
      await this.fallbackMemory.restoreStockOnCancellation(itemId, quantityToRestore);
      return;
    }
    await this.catalog.restoreStockOnCancellation(itemId, quantityToRestore);
  }

  public async completeReservedStock(itemId: string, quantityToComplete: number): Promise<void> {
    const mem = await this.fallbackMemory.getItemDetails(itemId);
    if (mem) return;
    await this.db.run({ system: true }, (tx) =>
      this.catalog.completeInTransaction(tx, itemId, quantityToComplete),
    );
  }
}

export class PostgresNeedSettlementAdapter implements INeedSettlementPort {
  constructor(
    private readonly db: IUnitOfWork,
    private readonly needs: NeedsManagementService,
  ) {}

  public async settleNeedEscrow(
    escrowId: string,
    outcome: 'COMPLETED' | 'CANCELLED',
  ): Promise<void> {
    await this.db.run({ system: true }, async (tx) => {
      const exists = await tx.query<{ escrow_id: string }>(
        'SELECT escrow_id FROM need_commitments WHERE escrow_id = $1',
        [escrowId],
      );
      if (exists.rowCount && exists.rowCount > 0) {
        await this.needs.settleInTransaction(tx, escrowId, outcome);
      }
    });
  }

  public async getNeedMetadata(needId: string): Promise<{
    category: CategoryEnum;
    buyerIsFreshman?: boolean;
  } | null> {
    return this.db.run({ system: true }, async (tx) => {
      const res = await tx.query<{ category: CategoryEnum; is_freshman: boolean }>(
        `SELECT n.category, u.is_freshman
         FROM needs n
         JOIN users u ON u.id = n.owner_id
         WHERE n.id = $1`,
        [needId],
      );
      const row = res.rows[0];
      if (!row) return null;
      return {
        category: row.category,
        buyerIsFreshman: row.is_freshman,
      };
    });
  }
}
