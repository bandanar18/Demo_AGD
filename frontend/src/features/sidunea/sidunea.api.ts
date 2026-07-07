import { api } from '@/lib/api/client';

export interface SiduneaReference {
  id: number;
  importOperationId: number | null;
  exportOperationId: number | null;
  referenceType: string;
  referenceNumber: string | null;
  statusCode: string;
  sourceDescription: string;
  recordedAt: string;
  recordedBy: number | null;
  isOfficial: boolean;
  payload: Record<string, any>;
}

export const siduneaApi = {
  getReferences: async (operationId: number | string): Promise<SiduneaReference[]> => {
    const { data } = await api.get(`/sidunea/operations/${operationId}/references`);
    return data;
  },
  registerReference: async (payload: {
    operationId: string;
    operationType: 'import' | 'export';
    referenceType: string;
    referenceNumber?: string;
    payload?: Record<string, any>;
  }): Promise<SiduneaReference> => {
    const { data } = await api.post('/sidunea/references', payload);
    return data;
  },
};
