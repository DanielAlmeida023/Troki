import { randomUUID } from 'node:crypto';
import { DAYS_60, type Clock } from '../../../shared/clock.js';
import type { CreateItemInput } from '../../../shared/contracts/marketplace-contracts.js';
import { createItemSchema } from '../../../shared/contracts/marketplace-contracts.js';
import type { IItemRepository } from '../domain/repositories/IItemRepository.js';
import { validateSpecs } from '../../../shared/contracts/marketplace-specifications.js';
import type { IValuationEngine } from '../../../shared/contracts/valuation-contracts.js';
import type { Item } from '../domain/entities/Item.js';
import type { SqlClient } from '../../../shared/db/unit-of-work.js';
export class CreateItemUseCase {
  constructor(
    private readonly valuation: IValuationEngine,
    private readonly clock: Clock,
  ) {}
  async execute(
    ownerId: string,
    input: CreateItemInput,
    repo: IItemRepository,
    tx?: SqlClient,
  ): Promise<Item> {
    input = createItemSchema.parse(input);
    const specs = validateSpecs(input.category, input.specs);
    const price = await this.valuation.execute(
      {
        category: input.category,
        condition: input.condition,
        isSolidarityDonation: input.isSolidarityDonation,
        customPriceTL: input.customPriceTL,
      },
      tx,
    );
    const now = this.clock.now();
    const item: Item = {
      id: randomUUID(),
      owner_id: ownerId,
      title: input.title,
      description: input.description,
      category: input.category,
      condition: input.condition,
      specs,
      operational_checklist: input.operationalChecklist,
      unit_price_tl: price.unitPriceTL,
      is_solidarity_donation: input.isSolidarityDonation,
      preferred_safe_point: input.preferredSafePoint,
      quantity_total: input.quantityTotal,
      quantity_available: input.quantityTotal,
      quantity_reserved: 0,
      quantity_delivered: 0,
      status: 'ACTIVE',
      created_at: now,
      last_activity_at: now,
      expires_at: new Date(now.getTime() + DAYS_60),
      image_ids: input.imageIds,
    };
    await repo.insert(item);
    return item;
  }
}
