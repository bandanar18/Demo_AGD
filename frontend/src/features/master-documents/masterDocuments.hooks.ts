import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { masterDocumentsApi } from './masterDocuments.api';

export const masterDocumentKeys = {
  all: ['master-documents'] as const,
};

export function useMasterDocuments() {
  return useQuery({ queryKey: masterDocumentKeys.all, queryFn: masterDocumentsApi.list });
}

export function useCreateMasterDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: masterDocumentsApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: masterDocumentKeys.all }),
  });
}

export function useReviewMasterDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { status: string; rejectionReason?: string } }) => masterDocumentsApi.review(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: masterDocumentKeys.all }),
  });
}
