import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wmsApi } from './wms.api';

export const wmsKeys = {
  all: ['wms'] as const,
  locations: () => [...wmsKeys.all, 'locations'] as const,
  inventory: () => [...wmsKeys.all, 'inventory'] as const,
  movements: (inventoryId?: number) => [...wmsKeys.all, 'movements', inventoryId] as const,
  scaleTickets: (caseId?: number) => [...wmsKeys.all, 'scale-tickets', caseId] as const,
};

export function useLocations() {
  return useQuery({ queryKey: wmsKeys.locations(), queryFn: wmsApi.getLocations });
}

export function useCreateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wmsApi.createLocation,
    onSuccess: () => qc.invalidateQueries({ queryKey: wmsKeys.locations() }),
  });
}

export function useRegisterReception() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wmsApi.registerReception,
    onSuccess: () => qc.invalidateQueries({ queryKey: wmsKeys.inventory() }),
  });
}

export function useInventory() {
  return useQuery({ queryKey: wmsKeys.inventory(), queryFn: wmsApi.getInventory });
}

export function useRelocateInventory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wmsApi.relocateInventory,
    onSuccess: () => qc.invalidateQueries({ queryKey: wmsKeys.inventory() }),
  });
}

export function useDispatchInventory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: wmsApi.dispatchInventory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: wmsKeys.inventory() });
      qc.invalidateQueries({ queryKey: wmsKeys.movements() });
    },
  });
}

export function useMovements(inventoryId?: number) {
  return useQuery({
    queryKey: wmsKeys.movements(inventoryId),
    queryFn: () => wmsApi.getMovements(inventoryId),
  });
}

export function useScaleTickets(caseId?: number) {
  return useQuery({
    queryKey: wmsKeys.scaleTickets(caseId),
    queryFn: () => wmsApi.getScaleTickets(caseId),
  });
}
