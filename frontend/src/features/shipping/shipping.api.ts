import { api } from '@/lib/api/client';

export interface Vessel {
  id: number;
  uuid: string;
  providerId: number | null;
  imoNumber: string | null;
  name: string;
  vesselType: string;
  flagCountry: string | null;
  grossTonnage: string | null;
  netTonnage: string | null;
  yearBuilt: number | null;
  operatorName: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Voyage {
  id: number;
  uuid: string;
  vesselId: number;
  voyageNumber: string;
  providerId: number | null;
  portOfLoading: string | null;
  portOfDischarge: string | null;
  eta: string | null;
  etd: string | null;
  ata: string | null;
  atd: string | null;
  status: string; // scheduled, in_transit, arrived, completed, cancelled
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CanalStatusLog {
  id: number;
  importOperationId: number | null;
  exportOperationId: number | null;
  referenceId: number | null;
  statusType: string;
  canal: string | null; // verde | amarillo | rojo
  duaNumber: string | null;
  payload: Record<string, any>;
  isOfficial: boolean;
  recordedBy: number | null;
  occurredAt: string;
  createdAt: string;
}

export const shippingApi = {
  // Vessels
  getVessels: async (providerId?: string) => {
    const params = providerId ? { providerId } : {};
    const { data } = await api.get<Vessel[]>('/shipping/vessels', { params });
    return data;
  },
  createVessel: async (payload: Partial<Vessel>) => {
    const { data } = await api.post<Vessel>('/shipping/vessels', payload);
    return data;
  },
  updateVessel: async (id: number, payload: Partial<Vessel>) => {
    const { data } = await api.patch<Vessel>(`/shipping/vessels/${id}`, payload);
    return data;
  },
  deleteVessel: async (id: number) => {
    const { data } = await api.delete(`/shipping/vessels/${id}`);
    return data;
  },

  // Voyages
  getVoyages: async (providerId?: string, vesselId?: string) => {
    const params: any = {};
    if (providerId) params.providerId = providerId;
    if (vesselId) params.vesselId = vesselId;
    const { data } = await api.get<Voyage[]>('/shipping/voyages', { params });
    return data;
  },
  createVoyage: async (payload: Partial<Voyage>) => {
    const { data } = await api.post<Voyage>('/shipping/voyages', payload);
    return data;
  },
  updateVoyage: async (id: number, payload: Partial<Voyage>) => {
    const { data } = await api.patch<Voyage>(`/shipping/voyages/${id}`, payload);
    return data;
  },

  // Canal
  getCanalHistory: async (operationId: number) => {
    const { data } = await api.get<CanalStatusLog[]>(`/shipping/operations/${operationId}/canal-history`);
    return data;
  },
  registerCanalStatus: async (operationId: number, payload: {
    isImport?: boolean;
    canal?: string;
    statusType: string;
    duaNumber?: string;
    payload?: any;
  }) => {
    const { data } = await api.post(`/shipping/operations/${operationId}/canal-status`, payload);
    return data;
  }
};
