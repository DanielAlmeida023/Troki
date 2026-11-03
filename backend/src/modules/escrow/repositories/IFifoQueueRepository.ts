import { FifoQueueEntry } from "../domain/FifoQueueEntry.js";

export interface IFifoQueueRepository {
  enqueue(entry: FifoQueueEntry): Promise<number>; // returns queue position (1-based)
  peekHead(itemId: string): Promise<FifoQueueEntry | null>;
  dequeueHead(itemId: string): Promise<FifoQueueEntry | null>;
  getQueuePosition(itemId: string, buyerId: string): Promise<number>;
  getWaitingEntries(itemId: string): Promise<FifoQueueEntry[]>;
  save(entry: FifoQueueEntry): Promise<void>;
}
