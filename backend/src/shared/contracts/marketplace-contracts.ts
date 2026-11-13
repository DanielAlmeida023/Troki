import { z } from 'zod';
import { CategoryEnum, ItemCondition } from './exchange-contracts.js';

export const quantitySchema = z.number().int().min(1).max(10000);
// Authorized values live in safe_points (Dev 2); do not freeze its live catalog in TypeScript.
export const safePointSchema = z.string().regex(/^[A-Z][A-Z0-9_-]{0,63}$/);
export const checklistSchema = z
  .object({ functional: z.literal(true), safe: z.literal(true), clean: z.literal(true) })
  .strict();
export const specsSchema = z.record(z.string(), z.string().trim().min(1).max(120));
export type Specs = z.infer<typeof specsSchema>;
export const valuationSchema = z
  .object({
    category: z.enum(CategoryEnum),
    condition: z.enum(ItemCondition),
    isSolidarityDonation: z.boolean().default(false),
    customPriceTL: z.number().int().min(0).max(150).optional(),
  })
  .strict();
export type ValuationInput = z.infer<typeof valuationSchema>;
const imageIdsSchema = z
  .array(z.uuid())
  .max(5)
  .refine((ids) => new Set(ids).size === ids.length, 'Imágenes duplicadas');
export const createItemSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(2000).default(''),
    category: z.enum(CategoryEnum),
    condition: z.enum(ItemCondition),
    specs: specsSchema,
    operationalChecklist: checklistSchema,
    quantityTotal: quantitySchema,
    preferredSafePoint: safePointSchema,
    isSolidarityDonation: z.boolean().default(false),
    customPriceTL: z.number().int().min(0).max(150).optional(),
    imageIds: imageIdsSchema.default([]),
  })
  .strict();
export type CreateItemInput = z.infer<typeof createItemSchema>;
export const patchItemSchema = createItemSchema
  .omit({ category: true, imageIds: true })
  .partial()
  .extend({
    // PATCH must not inherit creation defaults: omitted fields must stay omitted.
    description: z.string().trim().max(2000).optional(),
    isSolidarityDonation: z.boolean().optional(),
    imageIds: imageIdsSchema.optional(),
    status: z.literal('ACTIVE').optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Actualización vacía');
export type PatchItemInput = z.infer<typeof patchItemSchema>;
export const publishNeedSchema = z
  .object({
    title: createItemSchema.shape.title,
    description: createItemSchema.shape.description,
    category: z.enum(CategoryEnum),
    specs: specsSchema,
    preferredSafePoint: safePointSchema,
    quantityNeeded: quantitySchema,
  })
  .strict();
export type PublishNeedInput = z.infer<typeof publishNeedSchema>;
export const submitOfferSchema = z
  .object({
    quantityOffered: quantitySchema,
    condition: z.enum(ItemCondition),
    specs: specsSchema,
    operationalChecklist: checklistSchema,
    isSolidarityDonation: z.boolean().default(false),
    customPriceTL: z.number().int().min(0).max(150).optional(),
  })
  .strict();
export type SubmitOfferInput = z.infer<typeof submitOfferSchema>;
export const acceptOfferSchema = z
  .object({ needId: z.uuid(), offerId: z.uuid(), acceptedQuantity: quantitySchema })
  .strict();
export type AcceptOfferInput = z.infer<typeof acceptOfferSchema>;
const queryInteger = (min: number, max: number) =>
  z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(min).max(max));
export const searchSchema = z
  .object({
    q: z.string().trim().max(120).default(''),
    category: z.enum(CategoryEnum).optional(),
    condition: z.enum(ItemCondition).optional(),
    size: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL']).optional(),
    preferredSafePoint: safePointSchema.optional(),
    minTL: queryInteger(0, 150).optional(),
    maxTL: queryInteger(0, 150).optional(),
    affordable: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .default(false),
    page: queryInteger(1, 10000).default(1),
    pageSize: queryInteger(1, 50).default(20),
  })
  .strict()
  .refine(
    (v) => v.minTL === undefined || v.maxTL === undefined || v.minTL <= v.maxTL,
    'Rango TL inválido',
  );
export type SearchInput = z.infer<typeof searchSchema>;
