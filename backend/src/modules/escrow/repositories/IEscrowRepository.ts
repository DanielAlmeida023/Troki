import { EscrowContract } from "../domain/EscrowContract.js";

export interface IEscrowRepository {
  findById(id: string): Promise<EscrowContract | null>;
  save(escrow: EscrowContract): Promise<void>;
  create(escrow: EscrowContract): Promise<void>;
  findByUserId(userId: string): Promise<EscrowContract[]>;
  findExpired(now: Date): Promise<EscrowContract[]>;
}
