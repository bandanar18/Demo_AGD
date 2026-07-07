import { api } from '@/lib/api/client';

export type ApplicationProfileKey =
  | 'importer_exporter'
  | 'customs_agent'
  | 'carrier'
  | 'agd_operator'
  | 'port_operator'
  | 'authorized_consultant'
  | 'legal_representative';

export interface ProfileRequirement {
  id: string;
  profileKey: ApplicationProfileKey;
  documentType: string;
  label: string;
  required: boolean;
  sortOrder: number;
}

export interface ApplicationDocument {
  id: string;
  applicationId: string;
  documentType: string;
  label: string;
  originalName: string | null;
  url: string | null;
  status: string;
  reviewNotes: string | null;
  uploadedAt: string;
}

export interface UserApplication {
  id: string;
  uuid: string;
  applicantUserId: string | null;
  applicantPartnerId: string | null;
  companyName: string;
  rif: string | null;
  requestedProfile: ApplicationProfileKey;
  status: string;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewNotes: string | null;
  rejectionReason: string | null;
  createdAt: string;
  documents: ApplicationDocument[];
}

export interface CreateApplicationInput {
  requestedProfile: ApplicationProfileKey;
  companyName: string;
  rif?: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
}

export const userApplicationsApi = {
  async requirements(profileKey?: ApplicationProfileKey): Promise<ProfileRequirement[]> {
    const { data } = await api.get(profileKey ? `/user-applications/requirements/${profileKey}` : '/user-applications/requirements');
    return data;
  },
  async mine(): Promise<UserApplication[]> {
    const { data } = await api.get('/user-applications/me');
    return data;
  },
  async all(): Promise<UserApplication[]> {
    const { data } = await api.get('/user-applications');
    return data;
  },
  async create(input: CreateApplicationInput): Promise<UserApplication> {
    const { data } = await api.post('/user-applications', input);
    return data;
  },
  async submit(id: string): Promise<UserApplication> {
    const { data } = await api.post(`/user-applications/${id}/submit`);
    return data;
  },
  async uploadDocument(id: string, file: File, documentType: string, label: string): Promise<ApplicationDocument> {
    const form = new FormData();
    form.append('file', file);
    form.append('documentType', documentType);
    form.append('label', label);
    const { data } = await api.post(`/user-applications/${id}/documents`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return data;
  },
  async review(id: string, payload: { action: string; reviewNotes?: string; rejectionReason?: string }): Promise<UserApplication> {
    const { data } = await api.patch(`/user-applications/${id}/review`, payload);
    return data;
  },
  async reviewDocument(id: string, docId: string, payload: { status: string; reviewNotes?: string }): Promise<ApplicationDocument> {
    const { data } = await api.patch(`/user-applications/${id}/documents/${docId}/status`, payload);
    return data;
  },
};
