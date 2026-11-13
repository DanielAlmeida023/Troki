import { z } from 'zod';
import { CategoryEnum } from './exchange-contracts.js';
import type { Specs } from './marketplace-contracts.js';
const text = z.string().trim().min(1).max(120);
const schemas: Record<CategoryEnum, z.ZodType<Specs>> = {
  BATAS: z
    .object({
      size: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL']).optional(),
      talla: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL']).optional(),
      pedigree: text.optional(),
    })
    .passthrough()
    .transform((s) => ({
      size: s.size ?? s.talla ?? 'M',
      ...(s.pedigree ? { pedigree: s.pedigree } : {}),
    })),
  CALCULADORAS: z.object({ model: text }).catchall(text),
  LIBROS: z.object({ format: z.enum(['FISICO', 'ANILLADO']), isbn: text.optional() }).catchall(text),
  DIBUJO: z.object({ format: text }).catchall(text),
  MAQUETAS: z.object({ format: text }).catchall(text),
  ACCESORIOS: z.object({ format: text }).catchall(text),
};
export function validateSpecs(category: CategoryEnum, specs: Specs): Specs {
  return schemas[category].parse(specs);
}
