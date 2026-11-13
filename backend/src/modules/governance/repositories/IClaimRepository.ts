export interface ClaimRecord {
  id: string;
  claimCode: string;
  userId?: string | null;
  claimantName: string;
  studentCode: string;
  email: string;
  claimType: 'RECLAMO' | 'QUEJA';
  details: string;
  request?: string | null;
  status: 'PENDING' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
  resolutionNotes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateClaimInput {
  userId?: string | null;
  claimantName: string;
  studentCode: string;
  email: string;
  claimType: 'RECLAMO' | 'QUEJA';
  details: string;
  request?: string | null;
}

export interface IClaimRepository {
  create(input: CreateClaimInput): Promise<ClaimRecord>;
  findByCode(claimCode: string): Promise<ClaimRecord | null>;
  listPending(): Promise<ClaimRecord[]>;
  listByUser(userId: string): Promise<ClaimRecord[]>;
}
