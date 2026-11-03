import { z } from "zod";
import crypto from "node:crypto";
import { INeedRepository } from "../repositories/INeedRepository.js";
import { NeedPost } from "../domain/NeedPost.js";
import { CategoryEnum } from "../../../shared/contracts/exchange-contracts.js";

export const PublishNeedSchema = z.object({
  studentId: z.string().uuid(),
  title: z.string().min(3).max(100),
  description: z.string().min(10).max(1000),
  category: z.nativeEnum(CategoryEnum),
  maxBudgetTL: z.number().int().min(0).max(150),
  quantityNeeded: z.number().int().positive().max(20),
  urgencyDays: z.number().int().min(1).max(30),
});
export type PublishNeedDTO = z.infer<typeof PublishNeedSchema>;

export class PublishNeedUseCase {
  constructor(private needRepo: INeedRepository) {}

  public async execute(dto: PublishNeedDTO): Promise<NeedPost> {
    const now = new Date();
    const need = new NeedPost({
      id: crypto.randomUUID(),
      studentId: dto.studentId,
      title: dto.title,
      description: dto.description,
      category: dto.category,
      maxBudgetTL: dto.maxBudgetTL,
      quantityNeeded: dto.quantityNeeded,
      urgencyDays: dto.urgencyDays,
      isActive: true,
      expiresAt: NeedPost.calculateExpiration60Days(now), // 60 días
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    await this.needRepo.createNeed(need);
    return need;
  }
}
