import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  providersApi,
  CreateProviderInput,
  ProviderQueryParams,
  UpsertProviderProfileInput,
  VerifyProviderInput,
} from './providers.api';

// ────────────────────────────────────────────────────────────────────────────
// Query keys
// ────────────────────────────────────────────────────────────────────────────
export const providerKeys = {
  all: ['providers'] as const,
  lists: () => [...providerKeys.all, 'list'] as const,
  list: (params?: ProviderQueryParams) => [...providerKeys.lists(), params] as const,
  detail: (id: string) => [...providerKeys.all, 'detail', id] as const,
  verifications: (id: string) => [...providerKeys.all, 'verifications', id] as const,
};

// ────────────────────────────────────────────────────────────────────────────
// Queries
// ────────────────────────────────────────────────────────────────────────────
export function useProviders(params?: ProviderQueryParams) {
  return useQuery({
    queryKey: providerKeys.list(params),
    queryFn: () => providersApi.list(params),
  });
}

export function useProvider(id: string) {
  return useQuery({
    queryKey: providerKeys.detail(id),
    queryFn: () => providersApi.get(id),
    enabled: !!id,
  });
}

export function useProviderVerifications(id: string) {
  return useQuery({
    queryKey: providerKeys.verifications(id),
    queryFn: () => providersApi.getVerificationHistory(id),
    enabled: !!id,
  });
}

// ────────────────────────────────────────────────────────────────────────────
// Mutations
// ────────────────────────────────────────────────────────────────────────────
export function useCreateProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProviderInput) => providersApi.create(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: providerKeys.lists() });
    },
  });
}

export function useUpdateProvider(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<CreateProviderInput>) => providersApi.update(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: providerKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: providerKeys.lists() });
    },
  });
}

export function useVerifyProvider(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyProviderInput) => providersApi.verify(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: providerKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: providerKeys.lists() });
      void qc.invalidateQueries({ queryKey: providerKeys.verifications(id) });
    },
  });
}

export function useUpsertProviderProfile(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertProviderProfileInput) => providersApi.upsertProfile(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: providerKeys.detail(id) });
    },
  });
}

export function useUpsertAgdProfile(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) => providersApi.upsertAgdProfile(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: providerKeys.detail(id) });
    },
  });
}

export function useUpsertCarrierProfile(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) => providersApi.upsertCarrierProfile(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: providerKeys.detail(id) });
    },
  });
}

export function useUpsertCustomsProfile(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) => providersApi.upsertCustomsProfile(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: providerKeys.detail(id) });
    },
  });
}
