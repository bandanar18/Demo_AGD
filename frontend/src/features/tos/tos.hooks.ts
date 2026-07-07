import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tosApi } from './tos.api';

export const tosKeys = {
  all: ['tos'] as const,
  vehicles: () => [...tosKeys.all, 'vehicles'] as const,
  drivers: () => [...tosKeys.all, 'drivers'] as const,
  slots: () => [...tosKeys.all, 'slots'] as const,
  slotsAdmin: () => [...tosKeys.all, 'slots', 'admin'] as const,
  appointments: () => [...tosKeys.all, 'appointments'] as const,
  transportOrders: () => [...tosKeys.all, 'transport-orders'] as const,
  tracking: (orderId: number) => [...tosKeys.all, 'tracking', orderId] as const,
};

export function useVehicles() {
  return useQuery({ queryKey: tosKeys.vehicles(), queryFn: tosApi.getVehicles });
}

export function useDrivers() {
  return useQuery({ queryKey: tosKeys.drivers(), queryFn: tosApi.getDrivers });
}

export function useCreateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tosApi.createVehicle,
    onSuccess: () => qc.invalidateQueries({ queryKey: tosKeys.vehicles() }),
  });
}

export function useCreateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tosApi.createDriver,
    onSuccess: () => qc.invalidateQueries({ queryKey: tosKeys.drivers() }),
  });
}

export function useSlots() {
  return useQuery({ queryKey: tosKeys.slots(), queryFn: tosApi.getSlots });
}

export function useSlotsAdmin() {
  return useQuery({ queryKey: tosKeys.slotsAdmin(), queryFn: tosApi.getSlotsAdmin });
}

export function useGateScan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tosApi.scanGate,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tosKeys.appointments() });
      qc.invalidateQueries({ queryKey: tosKeys.slots() });
    },
  });
}

export function useTransportOrders() {
  return useQuery({ queryKey: tosKeys.transportOrders(), queryFn: tosApi.getTransportOrders });
}

export function useTransportTracking(orderId: number | null) {
  return useQuery({
    queryKey: tosKeys.tracking(orderId!),
    queryFn: () => tosApi.getTransportTracking(orderId!),
    enabled: !!orderId,
  });
}

export function useUpdateTransportOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, payload }: { orderId: number; payload: import('./tos.api').UpdateTransportOrderStatusPayload }) =>
      tosApi.updateTransportOrderStatus(orderId, payload),
    onSuccess: (_, { orderId }) => {
      qc.invalidateQueries({ queryKey: tosKeys.transportOrders() });
      qc.invalidateQueries({ queryKey: tosKeys.tracking(orderId) });
      qc.invalidateQueries({ queryKey: tosKeys.vehicles() });
      qc.invalidateQueries({ queryKey: tosKeys.drivers() });
    },
  });
}

export function useAssignTransportOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, vehicleId, driverId }: { orderId: number; vehicleId: number; driverId: number }) =>
      tosApi.assignTransportOrder(orderId, { vehicleId, driverId }),
    onSuccess: (_, { orderId }) => {
      qc.invalidateQueries({ queryKey: tosKeys.transportOrders() });
      qc.invalidateQueries({ queryKey: tosKeys.tracking(orderId) });
      qc.invalidateQueries({ queryKey: tosKeys.vehicles() });
      qc.invalidateQueries({ queryKey: tosKeys.drivers() });
    },
  });
}

export function useCreateSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tosApi.createSlot,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tosKeys.slots() });
      qc.invalidateQueries({ queryKey: tosKeys.slotsAdmin() });
    },
  });
}

export function useToggleSlot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tosApi.toggleSlot,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tosKeys.slots() });
      qc.invalidateQueries({ queryKey: tosKeys.slotsAdmin() });
    },
  });
}

export function useMyAppointments() {
  return useQuery({ queryKey: tosKeys.appointments(), queryFn: tosApi.getMyAppointments });
}

export function useBookableOperations() {
  return useQuery({ queryKey: [...tosKeys.all, 'bookable-operations'], queryFn: tosApi.getBookableOperations });
}

export function useBookAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: tosApi.bookAppointment,
    onSuccess: () => qc.invalidateQueries({ queryKey: tosKeys.appointments() }),
  });
}

export function useScanGate() {
  return useMutation({ mutationFn: tosApi.scanGate });
}
