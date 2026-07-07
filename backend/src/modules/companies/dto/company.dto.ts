import { z } from 'zod';

// ────────────────────────────────────────────────────────────────────────────
// Create Company
// ────────────────────────────────────────────────────────────────────────────
export const createCompanySchema = z.object({
  name: z.string().min(2).max(255),
  vat: z.string().max(64).optional().nullable(),
  email: z.string().email().max(255).optional().nullable(),
  phone: z.string().max(64).optional().nullable(),
  mobile: z.string().max(64).optional().nullable(),
  street: z.string().max(255).optional().nullable(),
  street2: z.string().max(255).optional().nullable(),
  city: z.string().max(128).optional().nullable(),
  state_name: z.string().max(128).optional().nullable(),
  country_code: z.string().length(2).optional().nullable(),
  zip: z.string().max(32).optional().nullable(),
  website: z.string().url().max(255).optional().nullable(),
});
export type CreateCompanyDto = z.infer<typeof createCompanySchema>;

// ────────────────────────────────────────────────────────────────────────────
// Update Company
// ────────────────────────────────────────────────────────────────────────────
export const updateCompanySchema = createCompanySchema.partial();
export type UpdateCompanyDto = z.infer<typeof updateCompanySchema>;

// ────────────────────────────────────────────────────────────────────────────
// Verify Company (Superadmin / Admin Funcional)
// ────────────────────────────────────────────────────────────────────────────
export const verifyCompanySchema = z.object({
  action: z.enum(['approve', 'reject', 'suspend', 'reactivate']),
  notes: z.string().max(1000).optional().nullable(),
});
export type VerifyCompanyDto = z.infer<typeof verifyCompanySchema>;

// ────────────────────────────────────────────────────────────────────────────
// Invite Member
// ────────────────────────────────────────────────────────────────────────────
export const inviteMemberSchema = z.object({
  invitee_email: z.string().email().max(255),
  role_scope: z.enum([
    'admin', 'operator', 'approver', 'financial',
    'viewer', 'customs_agent', 'driver', 'dispatcher', 'container_yard',
  ]),
  notes: z.string().max(500).optional().nullable(),
});
export type InviteMemberDto = z.infer<typeof inviteMemberSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Accept Invitation
// ────────────────────────────────────────────────────────────────────────────
export const acceptInvitationSchema = z.object({
  token: z.string().min(32).max(128),
});
export type AcceptInvitationDto = z.infer<typeof acceptInvitationSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Query / filters
// ────────────────────────────────────────────────────────────────────────────
export const companyQuerySchema = z.object({
  search: z.string().optional(),
  active: z.string().optional().transform((v) => v === 'true' ? true : v === 'false' ? false : undefined),
  country_code: z.string().length(2).optional(),
  page: z.string().optional().transform((v) => parseInt(v ?? '1')),
  limit: z.string().optional().transform((v) => Math.min(parseInt(v ?? '20'), 100)),
});
export type CompanyQueryDto = z.infer<typeof companyQuerySchema>;
