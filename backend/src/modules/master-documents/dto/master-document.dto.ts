import { z } from 'zod';

export const createMasterDocumentSchema = z.object({
  documentType: z.string().min(2).max(128),
  title: z.string().min(2).max(255),
  documentNumber: z.string().max(128).optional(),
  operationId: z.string().optional(),
  operationType: z.enum(['import', 'export', 'transport', 'wms', 'tos']).optional(),
  quotationId: z.string().optional(),
  issuedAt: z.string().optional(),
  expiresAt: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});
export type CreateMasterDocumentDto = z.infer<typeof createMasterDocumentSchema>;

export const reviewMasterDocumentSchema = z.object({
  status: z.enum(['under_review', 'approved', 'rejected', 'expired', 'superseded']),
  rejectionReason: z.string().max(1000).optional(),
});
export type ReviewMasterDocumentDto = z.infer<typeof reviewMasterDocumentSchema>;
