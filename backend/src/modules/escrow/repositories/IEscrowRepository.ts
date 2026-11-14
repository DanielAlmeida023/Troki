import { EscrowContract } from "../domain/EscrowContract.js";

export interface ExchangeActivity {
  completedExchanges: number;
  deliveries: number;
  receipts: number;
  donations: number;
  participants: number;
}

export interface IEscrowRepository {
  getCompletedActivity(userId?: string): Promise<ExchangeActivity>;
  findById(id: string): Promise<EscrowContract | null>;
  save(escrow: EscrowContract): Promise<void>;
  create(escrow: EscrowContract): Promise<void>;
  findByUserId(userId: string): Promise<EscrowContract[]>;
  findExpired(now: Date): Promise<EscrowContract[]>;
}
