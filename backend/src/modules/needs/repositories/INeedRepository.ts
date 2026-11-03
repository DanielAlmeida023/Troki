import { NeedPost } from "../domain/NeedPost.js";
import { NeedOffer } from "../domain/NeedOffer.js";

export interface INeedRepository {
  findNeedById(id: string): Promise<NeedPost | null>;
  saveNeed(need: NeedPost): Promise<void>;
  createNeed(need: NeedPost): Promise<void>;
  listActiveNeeds(category?: string): Promise<NeedPost[]>;
  saveOffer(offer: NeedOffer): Promise<void>;
  getOffersByNeedId(needId: string): Promise<NeedOffer[]>;
}
