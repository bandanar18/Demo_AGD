import { api } from '@/lib/api/client';

// ────────────────────────────────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────────────────────────────────
export type ProviderType =
  | 'agd' | 'carrier' | 'customs_agent' | 'consolidator'
  | 'shipping_line' | 'port_operator' | 'insurer' | 'inspection' | 'complementary';

export type ProviderStatus = 'pending' | 'verified' | 'suspended' | 'rejected' | 'inactive';

export interface Provider {
  id: string;
  uuid: string;
  providerType: ProviderType;
  legalName: string;
  tradeName: string | null;
  taxId: string | null;
  slug: string;
  status: ProviderStatus;
  ratingAverage: string;
  ratingCount: number;
  metadata: Record<string, unknown>;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  profile?: ProviderProfile | null;
  partner?: { id: string; name: string; email: string | null } | null;
}

export interface ProviderProfile {
  id: string;
  headline: string | null;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  coverageZones: unknown[];
  operatingHours: Record<string, unknown>;
  certifications: unknown[];
  tags: string[];
  published: boolean;
  publishedAt: string | null;
}

export interface ProviderVerification {
  id: string;
  action: string;
  notes: string | null;
  evidence: unknown[];
  reviewedAt: string | null;
  createdAt: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

export interface CreateProviderInput {
  partner_id?: string | null;
  provider_type: ProviderType;
  legal_name: string;
  trade_name?: string | null;
  tax_id?: string | null;
  slug: string;
  metadata?: Record<string, unknown>;
}

export interface VerifyProviderInput {
  action: 'verified' | 'rejected' | 'suspended' | 'reactivated';
  notes?: string | null;
  evidence?: unknown[];
}

export interface UpsertProviderProfileInput {
  headline?: string | null;
  description?: string | null;
  logo_url?: string | null;
  banner_url?: string | null;
  coverage_zones?: unknown[];
  operating_hours?: Record<string, unknown>;
  certifications?: unknown[];
  tags?: string[];
  published?: boolean;
}

export interface ProviderQueryParams {
  search?: string;
  provider_type?: ProviderType;
  status?: ProviderStatus;
  page?: number;
  limit?: number;
}

// ────────────────────────────────────────────────────────────────────────────
// API
// ────────────────────────────────────────────────────────────────────────────
export const providersApi = {
  async create(input: CreateProviderInput): Promise<Provider> {
    const { data } = await api.post<Provider>('/providers', input);
    return data;
  },

  async list(params?: ProviderQueryParams): Promise<PaginatedResult<Provider>> {
    const { data } = await api.get<PaginatedResult<Provider>>('/providers', { params });
    return data;
  },

  async get(id: string): Promise<Provider> {
    const { data } = await api.get<Provider>(`/providers/${id}`);
    return data;
  },

  async update(id: string, input: Partial<CreateProviderInput>): Promise<Provider> {
    const { data } = await api.patch<Provider>(`/providers/${id}`, input);
    return data;
  },

  async verify(id: string, input: VerifyProviderInput): Promise<Provider> {
    const { data } = await api.post<Provider>(`/providers/${id}/verify`, input);
    return data;
  },

  async getVerificationHistory(id: string): Promise<ProviderVerification[]> {
    const { data } = await api.get<ProviderVerification[]>(`/providers/${id}/verifications`);
    return data;
  },

  async upsertProfile(id: string, input: UpsertProviderProfileInput): Promise<ProviderProfile> {
    const { data } = await api.post<ProviderProfile>(`/providers/${id}/profile`, input);
    return data;
  },

  async upsertAgdProfile(id: string, input: Record<string, unknown>): Promise<unknown> {
    const { data } = await api.post(`/providers/${id}/agd-profile`, input);
    return data;
  },

  async upsertCarrierProfile(id: string, input: Record<string, unknown>): Promise<unknown> {
    const { data } = await api.post(`/providers/${id}/carrier-profile`, input);
    return data;
  },

  async upsertCustomsProfile(id: string, input: Record<string, unknown>): Promise<unknown> {
    const { data } = await api.post(`/providers/${id}/customs-profile`, input);
    return data;
  },

  async upsertConsolidatorProfile(id: string, input: Record<string, unknown>): Promise<unknown> {
    const { data } = await api.post(`/providers/${id}/consolidator-profile`, input);
    return data;
  },

  async upsertShippingProfile(id: string, input: Record<string, unknown>): Promise<unknown> {
    const { data } = await api.post(`/providers/${id}/shipping-profile`, input);
    return data;
  },
};
