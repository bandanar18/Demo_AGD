import { z } from 'zod';

export const createCategorySchema = z.object({
  name:        z.string().min(2).max(255),
  description: z.string().optional(),
  parentId:    z.string().optional(),
  sortOrder:   z.number().int().min(0).default(0),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;
