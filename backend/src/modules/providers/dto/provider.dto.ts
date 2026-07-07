import { z } from 'zod';

// ────────────────────────────────────────────────────────────────────────────
// Provider types catalog (from DB parameters, mirrored here for validation)
// ────────────────────────────────────────────────────────────────────────────
export const PROVIDER_TYPES = [
  'agd', 'carrier', 'customs_agent', 'consolidator',
  'shipping_line', 'port_operator', 'insurer', 'inspection', 'complementary',
] as const;

// ────────────────────────────────────────────────────────────────────────────
// Create Provider
// ────────────────────────────────────────────────────────────────────────────
export const createProviderSchema = z.object({
  partner_id: z.coerce.string().optional().nullable(),
  provider_type: z.enum(PROVIDER_TYPES),
  legal_name: z.string().min(2).max(255),
  trade_name: z.string().max(255).optional().nullable(),
  tax_id: z.string().max(64).optional().nullable(),
  slug: z.string().min(2).max(255).regex(/^[a-z0-9-]+$/, 'Slug solo puede contener letras minúsculas, números y guiones'),
  metadata: z.record(z.unknown()).optional().default({}),
});
export type CreateProviderDto = z.infer<typeof createProviderSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Update Provider
// ────────────────────────────────────────────────────────────────────────────
export const updateProviderSchema = createProviderSchema.omit({ slug: true, provider_type: true }).partial();
export type UpdateProviderDto = z.infer<typeof updateProviderSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Verify Provider
// ────────────────────────────────────────────────────────────────────────────
export const verifyProviderSchema = z.object({
  action: z.enum(['verified', 'rejected', 'suspended', 'reactivated']),
  notes: z.string().max(1000).optional().nullable(),
  evidence: z.array(z.record(z.unknown())).optional().default([]),
});
export type VerifyProviderDto = z.infer<typeof verifyProviderSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Provider profile (public)
// ────────────────────────────────────────────────────────────────────────────
export const upsertProviderProfileSchema = z.object({
  headline: z.string().max(255).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  logo_url: z.string().url().max(512).optional().nullable(),
  banner_url: z.string().url().max(512).optional().nullable(),
  coverage_zones: z.array(z.unknown()).optional().default([]),
  operating_hours: z.record(z.unknown()).optional().default({}),
  certifications: z.array(z.unknown()).optional().default([]),
  tags: z.array(z.string()).optional().default([]),
  published: z.boolean().optional().default(false),
});
export type UpsertProviderProfileDto = z.infer<typeof upsertProviderProfileSchema>;

// ────────────────────────────────────────────────────────────────────────────
// AGD specialized profile
// ────────────────────────────────────────────────────────────────────────────
export const agdProfileSchema = z.object({
  warehouse_name: z.string().max(255).optional().nullable(),
  total_capacity_m3: z.coerce.number().nonnegative().optional().nullable(),
  available_capacity_m3: z.coerce.number().nonnegative().optional().nullable(),
  zones: z.array(z.unknown()).optional().default([]),
  customs_regimes: z.array(z.string()).optional().default([]),
  has_romana: z.boolean().optional().default(false),
  has_inspection: z.boolean().optional().default(false),
  has_reefer: z.boolean().optional().default(false),
  has_dangerous_goods: z.boolean().optional().default(false),
  coordinates: z.record(z.unknown()).optional().default({}),
  metadata: z.record(z.unknown()).optional().default({}),
});
export type AgdProfileDto = z.infer<typeof agdProfileSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Carrier specialized profile
// ────────────────────────────────────────────────────────────────────────────
export const carrierProfileSchema = z.object({
  fleet_size: z.coerce.number().int().nonnegative().optional().default(0),
  vehicle_types: z.array(z.string()).optional().default([]),
  cargo_types: z.array(z.string()).optional().default([]),
  coverage_zones: z.array(z.unknown()).optional().default([]),
  has_gps: z.boolean().optional().default(false),
  has_insurance: z.boolean().optional().default(false),
  insurance_expiry: z.string().date().optional().nullable(),
  metadata: z.record(z.unknown()).optional().default({}),
});
export type CarrierProfileDto = z.infer<typeof carrierProfileSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Customs agent specialized profile
// ────────────────────────────────────────────────────────────────────────────
export const customsAgentProfileSchema = z.object({
  license_number: z.string().max(128).optional().nullable(),
  license_expiry: z.string().date().optional().nullable(),
  specialties: z.array(z.string()).optional().default([]),
  portfolio_size: z.coerce.number().int().nonnegative().optional().default(0),
  operates_at: z.array(z.string()).optional().default([]),
  metadata: z.record(z.unknown()).optional().default({}),
});
export type CustomsAgentProfileDto = z.infer<typeof customsAgentProfileSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Consolidator specialized profile
// ────────────────────────────────────────────────────────────────────────────
export const consolidatorProfileSchema = z.object({
  consolidation_types: z.array(z.string()).optional().default([]),
  routes: z.array(z.unknown()).optional().default([]),
  container_types: z.array(z.string()).optional().default([]),
  metadata: z.record(z.unknown()).optional().default({}),
});
export type ConsolidatorProfileDto = z.infer<typeof consolidatorProfileSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Shipping line specialized profile
// ────────────────────────────────────────────────────────────────────────────
export const shippingLineProfileSchema = z.object({
  scac_code: z.string().max(10).optional().nullable(),
  ports_of_call: z.array(z.string()).optional().default([]),
  services: z.array(z.unknown()).optional().default([]),
  vessel_count: z.coerce.number().int().nonnegative().optional().default(0),
  metadata: z.record(z.unknown()).optional().default({}),
});
export type ShippingLineProfileDto = z.infer<typeof shippingLineProfileSchema>;

// ────────────────────────────────────────────────────────────────────────────
// Query / filters
// ────────────────────────────────────────────────────────────────────────────
export const providerQuerySchema = z.object({
  search: z.string().optional(),
  provider_type: z.enum(PROVIDER_TYPES).optional(),
  status: z.enum(['pending', 'verified', 'suspended', 'rejected', 'inactive']).optional(),
  page: z.string().optional().transform((v) => parseInt(v ?? '1')),
  limit: z.string().optional().transform((v) => Math.min(parseInt(v ?? '20'), 100)),
});
export type ProviderQueryDto = z.infer<typeof providerQuerySchema>;
