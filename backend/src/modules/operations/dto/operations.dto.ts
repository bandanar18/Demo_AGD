import { z } from 'zod';

export const createOperationSchema = z.object({
  orderId: z.string(),
  type: z.enum(['import', 'export']),
  originCountry: z.string().optional(),
  destinationCountry: z.string().optional(),
});
export type CreateOperationDto = z.infer<typeof createOperationSchema>;

export const validateDocumentSchema = z.object({
  action: z.enum(['approved', 'rejected']),
  notes: z.string().optional(),
});
export type ValidateDocumentDto = z.infer<typeof validateDocumentSchema>;
