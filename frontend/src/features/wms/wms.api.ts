import { api } from '@/lib/api/client';

export interface AgdZone {
  id: number;
  code: string;
  name: string;
  zoneType: string;
  description: string | null;
}

export interface Location {
  id: number;
  zoneId: number;
  code: string;
  name: string;
  locationType: string;
  occupied: boolean;
}

export interface InventoryItem {
  id: number;
  itemType: string | null;
  itemReference: string | null;
  quantity: number | null;
  weightKg: number | null;
  status: string;
  inventoryStatus: string;
  entryAt: string | null;
  location: { code: string; name: string } | null;
}

export interface ScaleTicket {
  id: number;
  ticketNumber: string;
  grossWeightKg: string;
  tareKg: string;
  netWeightKg: string;
  declaredWeightKg: string | null;
  differencePct: string | null;
  toleranceExceeded: boolean;
  weighedAt: string;
}

export interface ReceptionResult {
  success: boolean;
  ticketNumber: string;
  netWeightKg: number;
  differencePct: number | null;
  toleranceExceeded: boolean;
  status: 'approved' | 'flagged';
  generatedInventory: InventoryItem[];
}

export interface LocationsResponse {
  zones: AgdZone[];
  locations: Location[];
}

export interface InventoryMovement {
  id: number;
  inventoryId: number;
  movementType: 'relocation' | 'dispatch' | string;
  reason: string | null;
  itemReference: string | null;
  itemType: string | null;
}

export interface DispatchResult {
  success: boolean;
  dispatched: number;
  itemIds: number[];
  dispatchedAt: string;
}

export const wmsApi = {
  getLocations: async (): Promise<LocationsResponse> => {
    const { data } = await api.get('/wms/locations');
    return data;
  },
  createLocation: async (payload: {
    zoneId: string;
    code: string;
    name: string;
    locationType: string;
  }): Promise<Location> => {
    const { data } = await api.post('/wms/locations', payload);
    return data;
  },
  registerReception: async (payload: {
    importOperationId: string;
    appointmentId?: string;
    grossWeightKg: number;
    tareWeightKg: number;
    declaredWeightKg?: number;
    items: Array<{ itemType: string; itemReference: string; quantity: number }>;
  }): Promise<ReceptionResult> => {
    const { data } = await api.post('/wms/reception', payload);
    return data;
  },
  getInventory: async (): Promise<InventoryItem[]> => {
    const { data } = await api.get('/wms/inventory');
    return data;
  },
  relocateInventory: async (payload: {
    inventoryId: string;
    toLocationId: string;
    reason?: string;
  }): Promise<{ success: boolean; message: string; inventoryId: number; newLocationId: number }> => {
    const { data } = await api.post('/wms/inventory/move', payload);
    return data;
  },
  getScaleTickets: async (caseId?: number): Promise<ScaleTicket[]> => {
    const params = caseId ? { caseId } : {};
    const { data } = await api.get('/wms/scale-tickets', { params });
    return data;
  },

  dispatchInventory: async (payload: {
    inventoryIds: string[];
    exportOperationId?: string;
    reason: string;
    vehicleId?: string;
    driverId?: string;
  }): Promise<DispatchResult> => {
    const { data } = await api.post('/wms/inventory/dispatch', payload);
    return data;
  },

  getMovements: async (inventoryId?: number): Promise<InventoryMovement[]> => {
    const params = inventoryId ? { inventoryId } : {};
    const { data } = await api.get('/wms/movements', { params });
    return data;
  },
};
