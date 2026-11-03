import { Wallet } from "../domain/Wallet.js";

export interface IWalletRepository {
  findByUserId(userId: string): Promise<Wallet | null>;
  findById(id: string): Promise<Wallet | null>;
  save(wallet: Wallet): Promise<void>;
  create(wallet: Wallet): Promise<void>;
}
