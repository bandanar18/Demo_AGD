import { api } from '@/lib/api/client';

export interface MasterDocument {
  id: string;
  uuid: string;
  ownerPartnerId: string;
  operationId: string | null;
  operationType: string | null;
  quotationId: string | null;
  documentType: string;
  documentNumber: string | null;
  title: string;
  originalName: string | null;
  url: string | null;
  status: string;
  issuedAt: string | null;
  expiresAt: string | null;
  metadata: Record<string, unknown>;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface CreateMasterDocumentInput {
  documentType: string;
  title: string;
  documentNumber?: string;
  operationId?: string;
  operationType?: string;
  quotationId?: string;
  issuedAt?: string;
  expiresAt?: string;
  file: File;
}

export const masterDocumentsApi = {
  async list(): Promise<MasterDocument[]> {
    const { data } = await api.get('/master-documents');
    return data;
  },
  async create(input: CreateMasterDocumentInput): Promise<MasterDocument> {
    const form = new FormData();
    form.append('file', input.file);
    form.append('documentType', input.documentType);
    form.append('title', input.title);
    if (input.documentNumber) form.append('documentNumber', input.documentNumber);
    if (input.operationId) form.append('operationId', input.operationId);
    if (input.operationType) form.append('operationType', input.operationType);
    if (input.quotationId) form.append('quotationId', input.quotationId);
    if (input.issuedAt) form.append('issuedAt', input.issuedAt);
    if (input.expiresAt) form.append('expiresAt', input.expiresAt);
    const { data } = await api.post('/master-documents', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    return data;
  },
  async review(id: string, payload: { status: string; rejectionReason?: string }): Promise<MasterDocument> {
    const { data } = await api.patch(`/master-documents/${id}/review`, payload);
    return data;
  },
};
