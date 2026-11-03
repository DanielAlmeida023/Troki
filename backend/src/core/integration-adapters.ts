import { createHash } from 'node:crypto';
import { AppError } from '../shared/contracts/error-contracts.js';
import {
  EscrowStatus,
  type AcceptNeedOfferEscrowDTO,
  type IEscrowServiceContract,
  type IWalletServiceContract,
  type RequestItemEscrowDTO,
} from '../shared/contracts/exchange-contracts.js';
import type { ITransactionalEscrowPort } from '../shared/contracts/integration-contracts.js';
import type { SqlClient } from '../shared/db/unit-of-work.js';
export class UnavailableEscrow implements ITransactionalEscrowPort {
  forTransaction(): IEscrowServiceContract {
    throw new AppError(
      503,
      'ESCROW_NOT_CONFIGURED',
      'El adaptador transaccional del Desarrollador 2 no está configurado.',
    );
  }
}
export class UnavailableWallet implements IWalletServiceContract {
  async getAvailableBalance(): Promise<{ availableTL: number; lockedTL: number }> {
    throw new AppError(
      503,
      'WALLET_NOT_CONFIGURED',
      'El servicio de billetera del Desarrollador 2 no está configurado.',
    );
  }
}
// Opt-in development simulation. No money, stock or production escrow is created.
export class MockEscrowService implements IEscrowServiceContract, ITransactionalEscrowPort {
  forTransaction(_tx: SqlClient): IEscrowServiceContract {
    return this;
  }
  private result(key: string) {
    const hex = createHash('sha256').update(key).digest('hex');
    const escrowId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
    return { success: true, escrowId, status: EscrowStatus.LOCKED_72H };
  }
  async createFromNeedOffer(dto: AcceptNeedOfferEscrowDTO) {
    return this.result(dto.offerId);
  }
  async createFromItemRequest(dto: RequestItemEscrowDTO) {
    return this.result(`${dto.itemId}:${dto.buyerId}`);
  }
  async getEscrowState() {
    return { status: EscrowStatus.LOCKED_72H, meetingScheduled: false };
  }
}
export class MockWalletService implements IWalletServiceContract {
  constructor(private readonly availableTL = 50) {}
  async getAvailableBalance() {
    return { availableTL: this.availableTL, lockedTL: 0 };
  }
}
