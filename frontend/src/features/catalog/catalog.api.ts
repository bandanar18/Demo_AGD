import { api } from '@/lib/api/client';
import type { PaymentPolicy } from './payment-policy';

// ────────────────────────────────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────────────────────────────────

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface ServiceRate {
  id: string;
  currencyCode: string;
  price: string;
  minQuantity: string;
  rateConditions: Record<string, any>;
  uom?: { name: string };
}

export interface ServiceRequirement {
  id: string;
  name: string;
  description: string | null;
  requirementType: string;
  mandatory: boolean;
  code: string | null;
}

export interface ServiceDocInput {
  id: string;
  typeKey: string;
  label: string;
  required: boolean;
  sortOrder: number;
}

export interface ServiceDocStatus {
  id: string;
  statusKey: string;
  label: string;
  color: string;
  isFinal: boolean;
  sortOrder: number;
}

export interface ServiceDeliverable {
  id: string;
  label: string;
  description: string | null;
  sortOrder: number;
}

export interface LogisticsService {
  id: string;
  uuid: string;
  providerId: string;
  categoryId: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  published: boolean;
  serviceScope: Record<string, any>;
  paymentPolicy?: PaymentPolicy;
  slaMinutes: number | null;
  requiresSiduneaReference: boolean;
  requiresDocuments: boolean;
  images?: string[];
  createdAt: string;
  updatedAt: string;
  // Relations
  category?: ServiceCategory;
  provider?: { id: string; legalName: string; tradeName?: string; slug?: string; providerType?: string };
  rates?: ServiceRate[];
  requirements?: ServiceRequirement[];
  docInputs?: ServiceDocInput[];
  docStatuses?: ServiceDocStatus[];
  deliverables?: ServiceDeliverable[];
}

export interface CreateCategoryDto {
  name: string;
  description?: string;
  parentId?: string;
  sortOrder?: number;
}

export interface UpdateCategoryDto {
  name?: string;
  description?: string;
  sortOrder?: number;
}

export interface CatalogQueryDto {
  search?: string;
  categoryId?: string;
  providerId?: string;
  providerSlug?: string;
  publishedOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateServiceDto {
  providerId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  serviceScope?: Record<string, any>;
  paymentPolicy?: PaymentPolicy;
  slaMinutes?: number;
  requiresSiduneaReference?: boolean;
  requiresDocuments?: boolean;
  published?: boolean;
  images?: string[];
  rates?: Array<{
    uomId?: string;
    currencyCode: string;
    price: number;
    minQuantity?: number;
    validFrom?: string;
    validTo?: string;
    rateConditions?: Record<string, any>;
  }>;
  requirements?: Array<{
    requirementType: string;
    code?: string;
    name: string;
    description?: string;
    mandatory: boolean;
  }>;
  docInputs?: Array<{
    typeKey: string;
    label: string;
    required: boolean;
  }>;
  docStatuses?: Array<{
    statusKey: string;
    label: string;
    color: string;
    isFinal: boolean;
  }>;
  deliverables?: Array<{
    label: string;
    description?: string;
  }>;
}

export interface UpdateServiceDto extends Partial<Omit<CreateServiceDto, 'providerId'>> {}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

// ────────────────────────────────────────────────────────────────────────────
// API
// ────────────────────────────────────────────────────────────────────────────

export const catalogApi = {
  async getCategories(): Promise<ServiceCategory[]> {
    const { data } = await api.get<ServiceCategory[]>('/catalog/categories');
    return data;
  },

  async getServices(params?: CatalogQueryDto): Promise<PaginatedResult<LogisticsService>> {
    const query = params
      ? {
          ...params,
          publishedOnly: params.publishedOnly !== undefined ? String(params.publishedOnly) : 'true',
        }
      : { publishedOnly: 'true' };
    const { data } = await api.get<PaginatedResult<LogisticsService>>('/catalog/services', { params: query });
    return data;
  },

  async getServiceBySlug(slug: string): Promise<LogisticsService> {
    const { data } = await api.get<LogisticsService>(`/catalog/services/${slug}`);
    return data;
  },

  async getServiceById(id: string): Promise<LogisticsService> {
    const { data } = await api.get<LogisticsService>(`/catalog/services/by-id/${id}`);
    return data;
  },

  async getHsCodes(query?: string): Promise<any[]> {
    const params = query ? `?q=${encodeURIComponent(query)}` : '';
    const { data } = await api.get(`/catalog/hs-codes${params}`);
    return data;
  },

  async createService(input: CreateServiceDto): Promise<LogisticsService> {
    const { data } = await api.post<LogisticsService>('/catalog/services', input);
    return data;
  },

  async uploadServiceImage(file: File): Promise<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    const { data } = await api.post<{ url: string }>('/catalog/uploads/image', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async updateService(id: string, input: UpdateServiceDto): Promise<LogisticsService> {
    const { data } = await api.patch<LogisticsService>(`/catalog/services/${id}`, input);
    return data;
  },

  async createCategory(input: CreateCategoryDto): Promise<ServiceCategory> {
    const { data } = await api.post<ServiceCategory>('/catalog/categories', input);
    return data;
  },

  async updateCategory(id: string, input: UpdateCategoryDto): Promise<ServiceCategory> {
    const { data } = await api.patch<ServiceCategory>(`/catalog/categories/${id}`, input);
    return data;
  },

  async deleteCategory(id: string): Promise<ServiceCategory> {
    const { data } = await api.delete<ServiceCategory>(`/catalog/categories/${id}`);
    return data;
  },
};
