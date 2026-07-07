import { api } from '@/lib/api/client';

export interface Vehicle {
  id: number;
  plateNumber: string;
  vehicleType: string;
  brand: string | null;
  status: string;
}

export interface Driver {
  id: number;
  identityDocument: string;
  fullName: string;
  licenseNumber: string | null;
  status: string;
}

export interface TosSlot {
  id: number;
  slotDate: string;
  startTime: string;
  endTime: string;
  totalCapacity: number;
  bookedCount: number;
  active: boolean;
}

export interface Appointment {
  id: number;
  qrToken: string;
  status: string;
  slot: { date: string; time: string };
  vehicle: { plateNumber: string };
  driver: { fullName: string };
}

export interface GateScanResult {
  success: boolean;
  eventType?: string;
  message: string;
}

export interface TransportTracking {
  id: number;
  status: string;
  eventAt: string;
  latitude: string | null;
  longitude: string | null;
  speedKph: string | null;
  source: string | null;
  notes: string | null;
}

export interface TransportOrder {
  id: number;
  orderNumber: string;
  status: string;
  originCity: string | null;
  destinationCity: string | null;
  carrierProviderId: number;
  vehicleId: number | null;
  driverId: number | null;
  vehiclePlate: string | null;
  driverName: string | null;
  scheduledAt: string | null;
  createdAt: string;
}

export interface UpdateTransportOrderStatusPayload {
  status: 'pending' | 'assigned' | 'in_transit' | 'arrived' | 'delayed' | 'completed';
  notes?: string;
  latitude?: number;
  longitude?: number;
  speedKph?: number;
}

export interface BookableOperation {
  operationId: number;
  operationType: 'import' | 'export';
  referenceNumber: string | null;
  transportOrderNumber: string;
  route: string | null;
}

export const tosApi = {
  getVehicles: async (): Promise<Vehicle[]> => {
    const { data } = await api.get('/tos/vehicles');
    return data;
  },
  createVehicle: async (payload: {
    plateNumber: string;
    vehicleType: string;
    brand?: string;
  }): Promise<Vehicle> => {
    const { data } = await api.post('/tos/vehicles', payload);
    return data;
  },
  getDrivers: async (): Promise<Driver[]> => {
    const { data } = await api.get('/tos/drivers');
    return data;
  },
  createDriver: async (payload: {
    identityDocument: string;
    fullName: string;
    licenseNumber?: string;
  }): Promise<Driver> => {
    const { data } = await api.post('/tos/drivers', payload);
    return data;
  },
  getSlots: async (): Promise<TosSlot[]> => {
    const { data } = await api.get('/tos/slots');
    return data;
  },
  getMyAppointments: async (): Promise<Appointment[]> => {
    const { data } = await api.get('/tos/appointments/my');
    return data;
  },
  bookAppointment: async (payload: {
    slotId: string;
    operationId: string;
    operationType: 'import' | 'export';
    vehicleId: string;
    driverId: string;
    notes?: string;
  }): Promise<Appointment> => {
    const { data } = await api.post('/tos/appointments', payload);
    return data;
  },
  scanGate: async (payload: { uuid: string }): Promise<GateScanResult> => {
    const { data } = await api.post('/tos/gate/scan', payload);
    return data;
  },

  getSlotsAdmin: async (): Promise<TosSlot[]> => {
    const { data } = await api.get('/tos/slots/admin');
    return data;
  },
  createSlot: async (payload: {
    slotDate: string;
    startTime: string;
    endTime: string;
    totalCapacity: number;
  }): Promise<TosSlot> => {
    const { data } = await api.post('/tos/slots', payload);
    return data;
  },
  toggleSlot: async (id: number): Promise<TosSlot> => {
    const { data } = await api.patch(`/tos/slots/${id}/toggle`);
    return data;
  },

  getTransportOrders: async (): Promise<TransportOrder[]> => {
    const { data } = await api.get('/tos/transport-orders');
    return data;
  },

  getTransportTracking: async (orderId: number): Promise<TransportTracking[]> => {
    const { data } = await api.get(`/tos/transport-orders/${orderId}/tracking`);
    return data;
  },

  updateTransportOrderStatus: async (orderId: number, payload: UpdateTransportOrderStatusPayload): Promise<TransportOrder> => {
    const { data } = await api.patch(`/tos/transport-orders/${orderId}/status`, payload);
    return data;
  },

  getBookableOperations: async (): Promise<BookableOperation[]> => {
    const { data } = await api.get('/tos/bookable-operations');
    return data;
  },

  assignTransportOrder: async (orderId: number, payload: { vehicleId: number; driverId: number }): Promise<TransportOrder> => {
    const { data } = await api.patch(`/tos/transport-orders/${orderId}/assign`, payload);
    return data;
  },
};
