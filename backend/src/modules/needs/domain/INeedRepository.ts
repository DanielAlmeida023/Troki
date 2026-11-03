import type { Need } from './entities/Need.js';
import type { NeedCommitment, NeedOffer } from './entities/NeedOffer.js';
export interface INeedRepository {
  findNeed(id: string, lock?: boolean): Promise<Need | undefined>;
  insertNeed(need: Need): Promise<void>;
  insertOffer(offer: NeedOffer): Promise<void>;
  findOffer(needId: string, id: string, lock?: boolean): Promise<NeedOffer | undefined>;
  findCommitment(offerId: string): Promise<NeedCommitment | undefined>;
  findCommitmentByEscrow(escrowId: string): Promise<NeedCommitment | undefined>;
  commit(need: Need, offer: NeedOffer, commitment: NeedCommitment): Promise<void>;
  settle(need: Need, offer: NeedOffer, commitment: NeedCommitment): Promise<void>;
  listOffers(needId: string): Promise<NeedOffer[]>;
}
