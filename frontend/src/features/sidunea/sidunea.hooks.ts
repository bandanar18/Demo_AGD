import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { siduneaApi } from './sidunea.api';

export const siduneaKeys = {
  all: ['sidunea'] as const,
  references: (opId: string) => [...siduneaKeys.all, 'operations', opId] as const,
};

export function useReferences(operationId: string) {
  return useQuery({ 
    queryKey: siduneaKeys.references(operationId), 
    queryFn: () => siduneaApi.getReferences(operationId),
    enabled: !!operationId
  });
}

export function useRegisterReference() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: siduneaApi.registerReference,
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: siduneaKeys.references(variables.operationId) });
    }
  });
}
