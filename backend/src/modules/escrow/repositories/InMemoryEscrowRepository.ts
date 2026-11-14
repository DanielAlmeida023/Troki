import { IEscrowRepository, type ExchangeActivity } from "./IEscrowRepository.js";
import { IFifoQueueRepository } from "./IFifoQueueRepository.js";
import { EscrowContract } from "../domain/EscrowContract.js";
import { FifoQueueEntry } from "../domain/FifoQueueEntry.js";
import { EscrowStatus } from "../../../shared/contracts/exchange-contracts.js";

export class InMemoryEscrowRepository implements IEscrowRepository {
  private escrows = new Map<string, EscrowContract>();

  public async getCompletedActivity(userId?: string): Promise<ExchangeActivity> {
    const rows = [...this.escrows.values()].filter(e => e.getStatus() === EscrowStatus.COMPLETED && (!userId || e.buyerId === userId || e.sellerId === userId));
    return {
      completedExchanges: rows.length,
      deliveries: rows.filter(e => !userId || e.sellerId === userId).length,
      receipts: rows.filter(e => !userId || e.buyerId === userId).length,
      donations: rows.filter(e => (!userId || e.sellerId === userId) && (e.isSolidarityDonation || e.totalAmountTL === 0)).length,
      participants: new Set(rows.flatMap(e => [e.buyerId, e.sellerId])).size,
    };
  }

  public async findById(id: string): Promise<EscrowContract | null> {
    return this.escrows.get(id) ?? null;
  }

  public async create(escrow: EscrowContract): Promise<void> {
    this.escrows.set(escrow.id, escrow);
  }

  public async save(escrow: EscrowContract): Promise<void> {
    this.escrows.set(escrow.id, escrow);
  }

  public async findByUserId(userId: string): Promise<EscrowContract[]> {
    return Array.from(this.escrows.values()).filter(
      (e) => e.buyerId === userId || e.sellerId === userId
    );
  }

  public async findExpired(now: Date): Promise<EscrowContract[]> {
    return Array.from(this.escrows.values()).filter((e) => {
      return (
        (e.getStatus() === EscrowStatus.LOCKED_72H ||
          e.getStatus() === EscrowStatus.MEETING_SCHEDULED) &&
        e.isExpired(now)
      );
    });
  }

  public clear(): void {
    this.escrows.clear();
  }
}

export class InMemoryFifoQueueRepository implements IFifoQueueRepository {
  private queues = new Map<string, FifoQueueEntry[]>(); // itemId -> list of entries

  public async enqueue(entry: FifoQueueEntry): Promise<number> {
    const list = this.queues.get(entry.itemId) ?? [];
    list.push(entry);
    this.queues.set(entry.itemId, list);
    const waiting = list.filter((e) => e.status === "WAITING");
    return waiting.length;
  }

  public async peekHead(itemId: string): Promise<FifoQueueEntry | null> {
    const list = this.queues.get(itemId) ?? [];
    return list.find((e) => e.status === "WAITING") ?? null;
  }

  public async dequeueHead(itemId: string): Promise<FifoQueueEntry | null> {
    const list = this.queues.get(itemId) ?? [];
    const entry = list.find((e) => e.status === "WAITING");
    if (entry) {
      entry.status = "FULFILLED";
    }
    return entry ?? null;
  }

  public async getQueuePosition(itemId: string, buyerId: string): Promise<number> {
    const list = this.queues.get(itemId) ?? [];
    const waiting = list.filter((e) => e.status === "WAITING");
    const index = waiting.findIndex((e) => e.buyerId === buyerId);
    return index >= 0 ? index + 1 : 0;
  }

  public async getWaitingEntries(itemId: string): Promise<FifoQueueEntry[]> {
    const list = this.queues.get(itemId) ?? [];
    return list.filter((e) => e.status === "WAITING");
  }

  public async save(entry: FifoQueueEntry): Promise<void> {
    const list = this.queues.get(entry.itemId) ?? [];
    const idx = list.findIndex((e) => e.id === entry.id);
    if (idx >= 0) {
      list[idx] = entry;
    } else {
      list.push(entry);
    }
    this.queues.set(entry.itemId, list);
  }

  public clear(): void {
    this.queues.clear();
  }
}
