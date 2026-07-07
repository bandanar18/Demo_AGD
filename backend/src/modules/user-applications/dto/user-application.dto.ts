import { z } from 'zod';

export const profileKeys = [
  'importer_exporter',
  'customs_agent',
  'carrier',
  'agd_operator',
  'port_operator',
  'authorized_consultant',
  'legal_representative',
] as const;

export const createUserApplicationSchema = z.object({
  requestedProfile: z.enum(profileKeys),
  companyName: z.string().min(2).max(255),
  rif: z.string().max(64).optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().max(64).optional(),
  notes: z.string().max(2000).optional(),
});
export type CreateUserApplicationDto = z.infer<typeof createUserApplicationSchema>;

export const updateUserApplicationSchema = createUserApplicationSchema.partial();
export type UpdateUserApplicationDto = z.infer<typeof updateUserApplicationSchema>;

export const reviewApplicationSchema = z.object({
  action: z.enum(['under_review', 'needs_correction', 'approved', 'rejected', 'blocked_initial', 'active', 'suspended']),
  reviewNotes: z.string().max(2000).optional(),
  rejectionReason: z.string().max(2000).optional(),
});
export type ReviewApplicationDto = z.infer<typeof reviewApplicationSchema>;

export const reviewDocumentSchema = z.object({
  status: z.enum(['approved', 'rejected', 'needs_correction']),
  reviewNotes: z.string().max(2000).optional(),
});
export type ReviewDocumentDto = z.infer<typeof reviewDocumentSchema>;
