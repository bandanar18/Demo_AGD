import { z } from 'zod';

export const linkInvoiceSchema = z.object({
  operationId: z.string(),
  odooAccountMoveId: z.string(),
});
export type LinkInvoiceDto = z.infer<typeof linkInvoiceSchema>;
