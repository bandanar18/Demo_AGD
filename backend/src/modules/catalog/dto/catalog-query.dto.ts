import { z } from 'zod';

export const catalogQuerySchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().optional(),
  providerId: z.string().optional(),
  providerSlug: z.string().optional(),
  publishedOnly: z.enum(['true', 'false']).transform(v => v === 'true').default('true'),
  page: z.string().regex(/^\d+$/).transform(Number).default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).default('20'),
});

export type CatalogQueryDto = z.infer<typeof catalogQuerySchema>;
