import { LedgerEntry } from "../domain/LedgerEntry.js";

export interface ILedgerRepository {
  append(entry: LedgerEntry): Promise<void>;
  findByWalletId(walletId: string, limit?: number): Promise<LedgerEntry[]>;
  getLatestEntry(walletId: string): Promise<LedgerEntry | null>;
  verifyChainIntegrity(walletId: string): Promise<{ isValid: boolean; brokenAtId?: string }>;
}
