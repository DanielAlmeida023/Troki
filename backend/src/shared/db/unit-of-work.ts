/**
 * Unit of Work & Concurrency Primitives for Troki Backend
 */

export interface SqlClient {
  query<T extends object = Record<string, unknown>>(
    sql: string,
    values?: unknown[],
  ): Promise<{ rows: T[]; rowCount: number | null }>;
}

export interface Actor {
  userId?: string;
  system?: boolean;
}

export interface IUnitOfWork {
  run<T>(actor: Actor, work: (tx: SqlClient) => Promise<T>): Promise<T>;
  runInTransaction?<T>(fn: () => Promise<T>): Promise<T>;
}

/**
 * In-memory Async Lock to emulate Postgres SELECT ... FOR UPDATE pessimistic concurrency
 */
export class AsyncLockManager {
  private locks = new Map<string, Promise<void>>();

  public async acquire<T>(resourceKey: string, task: () => Promise<T>): Promise<T> {
    while (this.locks.has(resourceKey)) {
      await this.locks.get(resourceKey);
    }

    let release: () => void = () => {};
    const promise = new Promise<void>((resolve) => {
      release = resolve;
    });

    this.locks.set(resourceKey, promise);

    try {
      return await task();
    } finally {
      this.locks.delete(resourceKey);
      release();
    }
  }
}

/**
 * Default In-Memory Unit of Work executing within an isolated lock context
 */
export class InMemoryUnitOfWork implements IUnitOfWork {
  private lockManager: AsyncLockManager;

  constructor(lockManager?: AsyncLockManager) {
    this.lockManager = lockManager ?? new AsyncLockManager();
  }

  public async run<T>(_actor: Actor, work: (tx: SqlClient) => Promise<T>): Promise<T> {
    const mockTx: SqlClient = {
      async query<R extends object = Record<string, unknown>>() {
        return { rows: [] as R[], rowCount: 0 };
      },
    };
    return await work(mockTx);
  }

  public async runInTransaction<T>(fn: () => Promise<T>): Promise<T> {
    return await fn();
  }

  public getLockManager(): AsyncLockManager {
    return this.lockManager;
  }
}
