import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shippingApi, Vessel, Voyage } from './shipping.api';

export const shippingKeys = {
  all: ['shipping'] as const,
  vessels: (providerId?: string) => [...shippingKeys.all, 'vessels', { providerId }] as const,
  voyages: (providerId?: string, vesselId?: string) => [...shippingKeys.all, 'voyages', { providerId, vesselId }] as const,
  canalHistory: (operationId: number) => [...shippingKeys.all, 'canal-history', operationId] as const,
};

// ─── Vessels ─────────────────────────────────────────────────────────────────

export function useVessels(providerId?: string) {
  return useQuery({
    queryKey: shippingKeys.vessels(providerId),
    queryFn: () => shippingApi.getVessels(providerId),
  });
}

export function useCreateVessel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Vessel>) => shippingApi.createVessel(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: shippingKeys.all }),
  });
}

export function useUpdateVessel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Vessel> }) => shippingApi.updateVessel(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: shippingKeys.all }),
  });
}

export function useDeleteVessel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => shippingApi.deleteVessel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: shippingKeys.all }),
  });
}

// ─── Voyages ─────────────────────────────────────────────────────────────────

export function useVoyages(providerId?: string, vesselId?: string) {
  return useQuery({
    queryKey: shippingKeys.voyages(providerId, vesselId),
    queryFn: () => shippingApi.getVoyages(providerId, vesselId),
  });
}

export function useCreateVoyage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Voyage>) => shippingApi.createVoyage(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: shippingKeys.all }),
  });
}

export function useUpdateVoyage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Voyage> }) => shippingApi.updateVoyage(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: shippingKeys.all }),
  });
}

// ─── Canal ───────────────────────────────────────────────────────────────────

export function useCanalHistory(operationId: number) {
  return useQuery({
    queryKey: shippingKeys.canalHistory(operationId),
    queryFn: () => shippingApi.getCanalHistory(operationId),
    enabled: !!operationId,
  });
}

export function useRegisterCanalStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ operationId, payload }: { operationId: number, payload: any }) => shippingApi.registerCanalStatus(operationId, payload),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: shippingKeys.canalHistory(variables.operationId) });
    },
  });
}
