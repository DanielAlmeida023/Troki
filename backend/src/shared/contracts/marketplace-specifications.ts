import { z } from 'zod';
import { CategoryEnum } from './exchange-contracts.js';
import type { Specs } from './marketplace-contracts.js';
const text = z.string().trim().min(1).max(120);
const schemas: Record<CategoryEnum, z.ZodType<Specs>> = {
  BATAS: z.object({ size: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL']) }).strict(),
  CALCULADORAS: z.object({ model: text }).strict(),
  LIBROS: z.object({ format: z.enum(['FISICO', 'ANILLADO']), isbn: text.optional() }).strict(),
  DIBUJO: z.object({ format: text }).strict(),
  MAQUETAS: z.object({ format: text }).strict(),
  ACCESORIOS: z.object({ format: text }).strict(),
};
export function validateSpecs(category: CategoryEnum, specs: Specs): Specs {
  return schemas[category].parse(specs);
}
