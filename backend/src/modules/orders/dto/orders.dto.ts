import { z } from 'zod';

export const addToCartSchema = z.object({
  serviceId: z.string(),
  providerId: z.string(),
  quantity: z.number().positive().default(1),
  metadata: z.record(z.any()).default({}),
});
export type AddToCartDto = z.infer<typeof addToCartSchema>;

export const requestQuotationSchema = z.object({
  serviceId: z.string(),
  providerId: z.string(),
  operationType: z.enum(['import', 'export', 'transit', 'reexport', 'bonded_storage']),
  quantity: z.number().positive().default(1),
  cargoSummary: z.record(z.any()).optional(),
  origin: z.record(z.any()).optional(),
  destination: z.record(z.any()).optional(),
  notes: z.string().optional(),
});
export type RequestQuotationDto = z.infer<typeof requestQuotationSchema>;

export const updateQuotationPriceSchema = z.object({
  lines: z.array(
    z.object({
      lineId: z.string(),
      unitPrice: z.number().min(0),
      taxAmount: z.number().min(0).default(0),
      conditions: z.record(z.any()).optional(),
    })
  ),
  providerNotes: z.string().optional(),
  validUntil: z.string().optional(),
});
export type UpdateQuotationPriceDto = z.infer<typeof updateQuotationPriceSchema>;

export const acceptQuotationSchema = z.object({
  clientNotes: z.string().optional(),
});
export type AcceptQuotationDto = z.infer<typeof acceptQuotationSchema>;

export const registerQuotationPaymentSchema = z.object({
  paymentMethod: z.enum(['transfer', 'cash', 'check', 'crypto', 'card']).default('transfer'),
  referenceNumber: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
  simulated: z.boolean().default(false),
});
export type RegisterQuotationPaymentDto = z.infer<typeof registerQuotationPaymentSchema>;

export const updateSuborderStateSchema = z.object({
  state: z.enum(['accepted', 'scheduled', 'in_progress', 'completed', 'rejected', 'cancelled']),
  notes: z.string().optional(),
});
export type UpdateSuborderStateDto = z.infer<typeof updateSuborderStateSchema>;

export const updateQuotationProcessStatusSchema = z.object({
  statusKey: z.string().min(1).max(64),
  notes: z.string().max(1000).optional(),
});
export type UpdateQuotationProcessStatusDto = z.infer<typeof updateQuotationProcessStatusSchema>;

export const updateQuotationDocumentStatusSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  rejectionReason: z.string().max(1000).optional(),
});
export type UpdateQuotationDocumentStatusDto = z.infer<typeof updateQuotationDocumentStatusSchema>;
