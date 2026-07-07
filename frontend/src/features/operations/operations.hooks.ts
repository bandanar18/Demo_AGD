import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { operationsApi } from './operations.api';

export const operationsKeys = {
  all: ['operations'] as const,
  cases: () => [...operationsKeys.all, 'cases'] as const,
  case: (id: number) => [...operationsKeys.cases(), id] as const,
  lists: () => [...operationsKeys.all, 'list'] as const,
  list: (type: 'import' | 'export') => [...operationsKeys.lists(), type] as const,
  details: () => [...operationsKeys.all, 'detail'] as const,
  detail: (id: string) => [...operationsKeys.details(), id] as const,
};

export function useClientCases() {
  return useQuery({
    queryKey: operationsKeys.cases(),
    queryFn: () => operationsApi.getCases(),
  });
}

export function useCaseById(id: number) {
  return useQuery({
    queryKey: operationsKeys.case(id),
    queryFn: () => operationsApi.getCaseById(id),
    enabled: !!id,
  });
}

export function useOperations(type: 'import' | 'export') {
  return useQuery({
    queryKey: operationsKeys.list(type),
    queryFn: () => operationsApi.getOperations(type),
  });
}

export function useOperationById(id: string) {
  return useQuery({
    queryKey: operationsKeys.detail(id),
    queryFn: () => operationsApi.getOperationById(id),
    enabled: !!id,
  });
}

export function useValidateDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ operationId, docId, payload }: { operationId: string; docId: string; payload: any }) =>
      operationsApi.validateDocument(operationId, docId, payload),
    onSuccess: (_, { operationId }) => {
      qc.invalidateQueries({ queryKey: operationsKeys.detail(operationId) });
    },
  });
}

export function useDiscrepancyMatrices() {
  return useQuery({
    queryKey: ['discrepancies', 'matrices'],
    queryFn: () => operationsApi.getDiscrepancyMatrices(),
  });
}

export function useDiscrepancyMatrixById(id: string) {
  return useQuery({
    queryKey: ['discrepancies', 'matrices', id],
    queryFn: () => operationsApi.getDiscrepancyMatrixById(Number(id)),
    enabled: !!id,
  });
}
