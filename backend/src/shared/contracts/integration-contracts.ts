import type { SqlClient } from '../db/unit-of-work.js';
import type { IEscrowServiceContract } from './exchange-contracts.js';
import { EscrowStatus } from './exchange-contracts.js';
import { z } from 'zod';

export interface IUserEligibilityContract {
  isFreshmanInTransaction(tx: SqlClient, userId: string): Promise<boolean>;
}
export const WalletBalanceSchema = z.object({
  availableTL: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  lockedTL: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
});
// Validate adapters as well as HTTP callers; return only the published response fields.
export const EscrowCreationResultSchema = z.object({
  success: z.boolean(),
  escrowId: z.uuid().optional(),
  status: z.union([z.enum(EscrowStatus), z.literal('WAITLIST_QUEUED')]),
  queuePosition: z.number().int().positive().optional(),
  expiresAt: z.iso.datetime({ offset: true }).optional(),
  errorMessage: z.string().max(2000).optional(),
});
export const EscrowStateSchema = z.object({
  status: z.enum(EscrowStatus),
  meetingScheduled: z.boolean(),
});

// Additive contract: Dev 2 MUST use the supplied transaction, without committing it.
export interface ITransactionalEscrowPort {
  forTransaction(tx: SqlClient): IEscrowServiceContract;
}
export interface INeedFulfillmentContract {
  settleInTransaction(
    tx: SqlClient,
    escrowId: string,
    outcome: 'COMPLETED' | 'CANCELLED',
  ): Promise<void>;
}
export interface IItemInventoryWriter {
  reserveInTransaction(tx: SqlClient, itemId: string, quantity: number): Promise<void>;
  releaseInTransaction(tx: SqlClient, itemId: string, quantity: number): Promise<void>;
  completeInTransaction(tx: SqlClient, itemId: string, quantity: number): Promise<void>;
}
