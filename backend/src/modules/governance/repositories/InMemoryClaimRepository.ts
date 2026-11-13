import { randomUUID } from 'node:crypto';
import type { IClaimRepository, ClaimRecord, CreateClaimInput } from './IClaimRepository.js';

export class InMemoryClaimRepository implements IClaimRepository {
  private claims: ClaimRecord[] = [];
  private seq = 1;

  async create(input: CreateClaimInput): Promise<ClaimRecord> {
    const now = new Date();
    const code = `REC-${now.getFullYear()}-${String(this.seq++).padStart(4, '0')}`;
    const record: ClaimRecord = {
      id: randomUUID(),
      claimCode: code,
      userId: input.userId ?? null,
      claimantName: input.claimantName,
      studentCode: input.studentCode,
      email: input.email,
      claimType: input.claimType,
      details: input.details,
      request: input.request ?? null,
      status: 'PENDING',
      resolutionNotes: null,
      createdAt: now,
      updatedAt: now,
    };
    this.claims.unshift(record);
    return record;
  }

  async findByCode(claimCode: string): Promise<ClaimRecord | null> {
    return this.claims.find((c) => c.claimCode === claimCode) ?? null;
  }

  async listPending(): Promise<ClaimRecord[]> {
    return this.claims.filter((c) => c.status === 'PENDING');
  }

  async listByUser(userId: string): Promise<ClaimRecord[]> {
    return this.claims.filter((c) => c.userId === userId);
  }
}
