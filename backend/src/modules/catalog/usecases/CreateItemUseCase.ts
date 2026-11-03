import { z } from "zod";
import crypto from "node:crypto";
import { ICatalogRepository } from "../repositories/ICatalogRepository.js";
import { CatalogItem } from "../domain/CatalogItem.js";
import { CategoryEnum, ItemCondition } from "../../../shared/contracts/exchange-contracts.js";

export const CreateItemSchema = z.object({
  sellerId: z.string().uuid(),
  title: z.string().min(3).max(100),
  description: z.string().min(10).max(1000),
  category: z.nativeEnum(CategoryEnum),
  condition: z.nativeEnum(ItemCondition),
  unitPriceTL: z.number().int().min(0).max(150),
  isSolidarityDonation: z.boolean(),
  quantity: z.number().int().positive().max(50),
  photoUrls: z.array(z.string().url()).min(1).max(5),
});
export type CreateItemDTO = z.infer<typeof CreateItemSchema>;

export class CreateItemUseCase {
  constructor(private catalogRepo: ICatalogRepository) {}

  public async execute(dto: CreateItemDTO): Promise<CatalogItem> {
    const now = new Date();
    const item = new CatalogItem({
      id: crypto.randomUUID(),
      sellerId: dto.sellerId,
      title: dto.title,
      description: dto.description,
      category: dto.category,
      condition: dto.condition,
      unitPriceTL: dto.isSolidarityDonation ? 0 : dto.unitPriceTL,
      isSolidarityDonation: dto.isSolidarityDonation,
      quantityAvailable: dto.quantity,
      initialQuantity: dto.quantity,
      photoUrls: dto.photoUrls,
      expiresAt: CatalogItem.calculateExpiration60Days(now), // 60 días
      isActive: true,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    await this.catalogRepo.create(item);
    return item;
  }
}
