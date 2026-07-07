import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApplicationProfileKey, userApplicationsApi } from './userApplications.api';

export const userApplicationKeys = {
  all: ['user-applications'] as const,
  mine: () => [...userApplicationKeys.all, 'mine'] as const,
  admin: () => [...userApplicationKeys.all, 'admin'] as const,
  requirements: (profile?: ApplicationProfileKey) => [...userApplicationKeys.all, 'requirements', profile ?? 'all'] as const,
};

export function useProfileRequirements(profile?: ApplicationProfileKey) {
  return useQuery({
    queryKey: userApplicationKeys.requirements(profile),
    queryFn: () => userApplicationsApi.requirements(profile),
  });
}

export function useMyApplications() {
  return useQuery({ queryKey: userApplicationKeys.mine(), queryFn: userApplicationsApi.mine });
}

export function useAdminApplications() {
  return useQuery({ queryKey: userApplicationKeys.admin(), queryFn: userApplicationsApi.all });
}

export function useCreateApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: userApplicationsApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: userApplicationKeys.mine() }),
  });
}

export function useSubmitApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: userApplicationsApi.submit,
    onSuccess: () => qc.invalidateQueries({ queryKey: userApplicationKeys.mine() }),
  });
}

export function useUploadApplicationDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, documentType, label }: { id: string; file: File; documentType: string; label: string }) =>
      userApplicationsApi.uploadDocument(id, file, documentType, label),
    onSuccess: () => qc.invalidateQueries({ queryKey: userApplicationKeys.mine() }),
  });
}

export function useReviewApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { action: string; reviewNotes?: string; rejectionReason?: string } }) =>
      userApplicationsApi.review(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userApplicationKeys.admin() });
      qc.invalidateQueries({ queryKey: userApplicationKeys.mine() });
    },
  });
}

export function useReviewApplicationDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, docId, payload }: { id: string; docId: string; payload: { status: string; reviewNotes?: string } }) =>
      userApplicationsApi.reviewDocument(id, docId, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: userApplicationKeys.admin() }),
  });
}
