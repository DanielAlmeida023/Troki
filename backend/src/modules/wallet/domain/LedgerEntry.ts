import crypto from "node:crypto";

export type LedgerTransactionType =
  | "SEED_BONUS"
  | "ESCROW_LOCK"
  | "ESCROW_UNLOCK"
  | "ESCROW_SETTLEMENT"
  | "SAFE_POINT_BONUS"
  | "GHOSTING_FINE"
  | "GHOSTING_COMPENSATION"
  | "LATE_CANCEL_FINE"
  | "DISPUTE_REFUND";

export interface LedgerEntryProps {
  id: string;
  walletId: string;
  transactionType: LedgerTransactionType;
  amount: number;
  balanceAfter: number;
  referenceId?: string; // e.g. escrowId or penaltyId
  previousHash: string;
  timestamp: string;
  currentHash?: string;
}

export class LedgerEntry {
  public readonly id: string;
  public readonly walletId: string;
  public readonly transactionType: LedgerTransactionType;
  public readonly amount: number;
  public readonly balanceAfter: number;
  public readonly referenceId?: string;
  public readonly previousHash: string;
  public readonly timestamp: string;
  public readonly currentHash: string;

  constructor(props: LedgerEntryProps) {
    this.id = props.id;
    this.walletId = props.walletId;
    this.transactionType = props.transactionType;
    this.amount = props.amount;
    this.balanceAfter = props.balanceAfter;
    this.referenceId = props.referenceId;
    this.previousHash = props.previousHash;
    this.timestamp = props.timestamp;
    this.currentHash = props.currentHash ?? this.calculateHash();
  }

  public calculateHash(): string {
    const rawData = [
      this.id,
      this.walletId,
      this.transactionType,
      this.amount.toString(),
      this.balanceAfter.toString(),
      this.referenceId ?? "",
      this.previousHash,
      this.timestamp,
    ].join("|");

    return crypto.createHash("sha256").update(rawData).digest("hex");
  }

  public verifyIntegrity(): boolean {
    return this.currentHash === this.calculateHash();
  }
}
