import { IWalletRepository } from "./IWalletRepository.js";
import { ILedgerRepository } from "./ILedgerRepository.js";
import { Wallet } from "../domain/Wallet.js";
import { LedgerEntry } from "../domain/LedgerEntry.js";

export class InMemoryWalletRepository implements IWalletRepository {
  private wallets = new Map<string, Wallet>();
  private userIndex = new Map<string, string>(); // userId -> walletId

  public async findByUserId(userId: string): Promise<Wallet | null> {
    const walletId = this.userIndex.get(userId);
    if (!walletId) return null;
    return this.wallets.get(walletId) ?? null;
  }

  public async findById(id: string): Promise<Wallet | null> {
    return this.wallets.get(id) ?? null;
  }

  public async create(wallet: Wallet): Promise<void> {
    this.wallets.set(wallet.id, wallet);
    this.userIndex.set(wallet.userId, wallet.id);
  }

  public async save(wallet: Wallet): Promise<void> {
    this.wallets.set(wallet.id, wallet);
    this.userIndex.set(wallet.userId, wallet.id);
  }

  public clear(): void {
    this.wallets.clear();
    this.userIndex.clear();
  }
}

export class InMemoryLedgerRepository implements ILedgerRepository {
  private entries: LedgerEntry[] = [];

  public async append(entry: LedgerEntry): Promise<void> {
    this.entries.push(entry);
  }

  public async findByWalletId(walletId: string, limit = 50): Promise<LedgerEntry[]> {
    return this.entries
      .filter((e) => e.walletId === walletId)
      .slice(-limit)
      .reverse();
  }

  public async getLatestEntry(walletId: string): Promise<LedgerEntry | null> {
    const walletEntries = this.entries.filter((e) => e.walletId === walletId);
    if (walletEntries.length === 0) return null;
    return walletEntries[walletEntries.length - 1] ?? null;
  }

  public async verifyChainIntegrity(walletId: string): Promise<{ isValid: boolean; brokenAtId?: string }> {
    const walletEntries = this.entries.filter((e) => e.walletId === walletId);
    let previousHash = "GENESIS";

    for (const entry of walletEntries) {
      if (entry.previousHash !== previousHash) {
        return { isValid: false, brokenAtId: entry.id };
      }
      if (!entry.verifyIntegrity()) {
        return { isValid: false, brokenAtId: entry.id };
      }
      previousHash = entry.currentHash;
    }

    return { isValid: true };
  }
}
