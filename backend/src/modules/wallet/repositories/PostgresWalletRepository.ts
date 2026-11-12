import type { IUnitOfWork, SqlClient } from '../../../shared/db/unit-of-work.js';
import type { IWalletRepository } from './IWalletRepository.js';
import type { ILedgerRepository } from './ILedgerRepository.js';
import { Wallet, type WalletProps } from '../domain/Wallet.js';
import { LedgerEntry, type LedgerTransactionType } from '../domain/LedgerEntry.js';

export type DbExecutor = SqlClient | IUnitOfWork;

function withTx<T>(db: DbExecutor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
  if ('query' in db) return work(db);
  return db.run({ system: true }, work);
}

interface WalletRow {
  id: string;
  user_id: string;
  balance_available: number;
  balance_locked: number;
  seed_claimed: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

interface LedgerRow {
  id: string;
  wallet_id: string;
  transaction_type: string;
  amount: number;
  balance_after: number;
  reference_id: string | null;
  previous_hash: string;
  current_hash: string;
  created_at: string | Date;
}

export class PostgresWalletRepository implements IWalletRepository {
  constructor(private readonly db: DbExecutor) {}

  public async findByUserId(userId: string): Promise<Wallet | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<WalletRow>(
        'SELECT id, user_id, balance_available, balance_locked, seed_claimed, created_at, updated_at FROM wallets WHERE user_id = $1 FOR UPDATE',
        [userId],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async findById(id: string): Promise<Wallet | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<WalletRow>(
        'SELECT id, user_id, balance_available, balance_locked, seed_claimed, created_at, updated_at FROM wallets WHERE id = $1 FOR UPDATE',
        [id],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async create(wallet: Wallet): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO wallets (id, user_id, balance_available, balance_locked, seed_claimed, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          wallet.id,
          wallet.userId,
          wallet.getAvailable().getAmount(),
          wallet.getLocked().getAmount(),
          wallet.isSeedClaimed(),
          wallet.createdAt,
          wallet.updatedAt,
        ],
      );
    });
  }

  public async save(wallet: Wallet): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `UPDATE wallets
         SET balance_available = $1, balance_locked = $2, seed_claimed = $3, updated_at = now()
         WHERE id = $4`,
        [
          wallet.getAvailable().getAmount(),
          wallet.getLocked().getAmount(),
          wallet.isSeedClaimed(),
          wallet.id,
        ],
      );
    });
  }

  private mapToDomain(row: WalletRow): Wallet {
    const props: WalletProps = {
      id: row.id,
      userId: row.user_id,
      balanceAvailable: row.balance_available,
      balanceLocked: row.balance_locked,
      seedClaimed: row.seed_claimed,
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      updatedAt:
        row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
    return new Wallet(props);
  }
}

export class PostgresLedgerRepository implements ILedgerRepository {
  constructor(private readonly db: DbExecutor) {}

  public async append(entry: LedgerEntry): Promise<void> {
    await withTx(this.db, async (tx) => {
      await tx.query(
        `INSERT INTO ledger_entries (id, wallet_id, transaction_type, amount, balance_after, reference_id, previous_hash, current_hash, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          entry.id,
          entry.walletId,
          entry.transactionType,
          entry.amount,
          entry.balanceAfter,
          entry.referenceId ?? null,
          entry.previousHash,
          entry.currentHash,
          entry.timestamp,
        ],
      );
    });
  }

  public async findByWalletId(walletId: string, limit = 50): Promise<LedgerEntry[]> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<LedgerRow>(
        `SELECT id, wallet_id, transaction_type, amount, balance_after, reference_id, previous_hash, current_hash, created_at
         FROM ledger_entries
         WHERE wallet_id = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [walletId, limit],
      );
      return res.rows.map((r) => this.mapToDomain(r));
    });
  }

  public async getLatestEntry(walletId: string): Promise<LedgerEntry | null> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<LedgerRow>(
        `SELECT id, wallet_id, transaction_type, amount, balance_after, reference_id, previous_hash, current_hash, created_at
         FROM ledger_entries
         WHERE wallet_id = $1
         ORDER BY created_at DESC
         LIMIT 1`,
        [walletId],
      );
      if (res.rows.length === 0 || !res.rows[0]) return null;
      return this.mapToDomain(res.rows[0]);
    });
  }

  public async verifyChainIntegrity(
    walletId: string,
  ): Promise<{ isValid: boolean; brokenAtId?: string }> {
    return withTx(this.db, async (tx) => {
      const res = await tx.query<LedgerRow>(
        `SELECT id, wallet_id, transaction_type, amount, balance_after, reference_id, previous_hash, current_hash, created_at
         FROM ledger_entries
         WHERE wallet_id = $1
         ORDER BY created_at ASC`,
        [walletId],
      );
      const entries = res.rows.map((r) => this.mapToDomain(r));
      let previousHash = 'GENESIS';

      for (const entry of entries) {
        if (entry.previousHash !== previousHash) {
          return { isValid: false, brokenAtId: entry.id };
        }
        if (!entry.verifyIntegrity()) {
          return { isValid: false, brokenAtId: entry.id };
        }
        previousHash = entry.currentHash;
      }

      return { isValid: true };
    });
  }

  private mapToDomain(row: LedgerRow): LedgerEntry {
    return new LedgerEntry({
      id: row.id,
      walletId: row.wallet_id,
      transactionType: row.transaction_type as LedgerTransactionType,
      amount: row.amount,
      balanceAfter: row.balance_after,
      referenceId: row.reference_id ?? undefined,
      previousHash: row.previous_hash,
      currentHash: row.current_hash,
      timestamp:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    });
  }
}
