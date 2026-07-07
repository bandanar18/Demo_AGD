import { api } from '@/lib/api/client';

// ────────────────────────────────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────────────────────────────────
export interface Company {
  id: string;
  name: string;
  vat: string | null;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  street: string | null;
  city: string | null;
  stateName: string | null;
  countryCode: string | null;
  website: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyMembership {
  id: string;
  userId: string;
  partnerId: string;
  roleScope: string;
  status: 'pending' | 'active' | 'suspended' | 'removed';
  approvedAt: string | null;
  createdAt: string;
}

export interface CompanyInvitation {
  id: string;
  uuid: string;
  partnerId: string;
  inviteeEmail: string;
  roleScope: string;
  token: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'expired' | 'cancelled';
  createdAt: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

export interface CreateCompanyInput {
  name: string;
  vat?: string | null;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  street?: string | null;
  street2?: string | null;
  city?: string | null;
  state_name?: string | null;
  country_code?: string | null;
  zip?: string | null;
  website?: string | null;
}

export interface VerifyCompanyInput {
  action: 'approve' | 'reject' | 'suspend' | 'reactivate';
  notes?: string | null;
}

export interface InviteMemberInput {
  invitee_email: string;
  role_scope: string;
  notes?: string | null;
}

export interface CompanyQueryParams {
  search?: string;
  active?: boolean;
  country_code?: string;
  page?: number;
  limit?: number;
}

// ────────────────────────────────────────────────────────────────────────────
// API
// ────────────────────────────────────────────────────────────────────────────
export const companiesApi = {
  async create(input: CreateCompanyInput): Promise<Company> {
    const { data } = await api.post<Company>('/companies', input);
    return data;
  },

  async list(params?: CompanyQueryParams): Promise<PaginatedResult<Company>> {
    const { data } = await api.get<PaginatedResult<Company>>('/companies', { params });
    return data;
  },

  async get(id: string): Promise<Company> {
    const { data } = await api.get<Company>(`/companies/${id}`);
    return data;
  },

  async update(id: string, input: Partial<CreateCompanyInput>): Promise<Company> {
    const { data } = await api.patch<Company>(`/companies/${id}`, input);
    return data;
  },

  async verify(id: string, input: VerifyCompanyInput): Promise<Company> {
    const { data } = await api.post<Company>(`/companies/${id}/verify`, input);
    return data;
  },

  async getMembers(companyId: string): Promise<CompanyMembership[]> {
    const { data } = await api.get<CompanyMembership[]>(`/companies/${companyId}/members`);
    return data;
  },

  async inviteMember(companyId: string, input: InviteMemberInput): Promise<CompanyInvitation> {
    const { data } = await api.post<CompanyInvitation>(`/companies/${companyId}/members/invite`, input);
    return data;
  },

  async acceptInvitation(token: string): Promise<CompanyMembership> {
    const { data } = await api.post<CompanyMembership>('/companies/invitations/accept', { token });
    return data;
  },

  async removeMember(companyId: string, userId: string): Promise<void> {
    await api.delete(`/companies/${companyId}/members/${userId}`);
  },

  async myCompanies(): Promise<Company[]> {
    const { data } = await api.get<Company[]>('/users/me/companies');
    return data;
  },

  async myMemberships(): Promise<CompanyMembership[]> {
    const { data } = await api.get<CompanyMembership[]>('/users/me/memberships');
    return data;
  },
};
