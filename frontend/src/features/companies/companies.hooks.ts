import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  companiesApi,
  CompanyQueryParams,
  CreateCompanyInput,
  InviteMemberInput,
  VerifyCompanyInput,
} from './companies.api';

// ────────────────────────────────────────────────────────────────────────────
// Query keys
// ────────────────────────────────────────────────────────────────────────────
export const companyKeys = {
  all: ['companies'] as const,
  lists: () => [...companyKeys.all, 'list'] as const,
  list: (params?: CompanyQueryParams) => [...companyKeys.lists(), params] as const,
  detail: (id: string) => [...companyKeys.all, 'detail', id] as const,
  members: (id: string) => [...companyKeys.all, 'members', id] as const,
  myCompanies: () => [...companyKeys.all, 'mine'] as const,
  myMemberships: () => [...companyKeys.all, 'memberships'] as const,
};

// ────────────────────────────────────────────────────────────────────────────
// Queries
// ────────────────────────────────────────────────────────────────────────────
export function useCompanies(params?: CompanyQueryParams) {
  return useQuery({
    queryKey: companyKeys.list(params),
    queryFn: () => companiesApi.list(params),
  });
}

export function useCompany(id: string) {
  return useQuery({
    queryKey: companyKeys.detail(id),
    queryFn: () => companiesApi.get(id),
    enabled: !!id,
  });
}

export function useCompanyMembers(companyId: string) {
  return useQuery({
    queryKey: companyKeys.members(companyId),
    queryFn: () => companiesApi.getMembers(companyId),
    enabled: !!companyId,
  });
}

export function useMyCompanies() {
  return useQuery({
    queryKey: companyKeys.myCompanies(),
    queryFn: () => companiesApi.myCompanies(),
  });
}

export function useMyMemberships() {
  return useQuery({
    queryKey: companyKeys.myMemberships(),
    queryFn: () => companiesApi.myMemberships(),
  });
}

// ────────────────────────────────────────────────────────────────────────────
// Mutations
// ────────────────────────────────────────────────────────────────────────────
export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCompanyInput) => companiesApi.create(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: companyKeys.lists() });
      void qc.invalidateQueries({ queryKey: companyKeys.myCompanies() });
    },
  });
}

export function useUpdateCompany(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<CreateCompanyInput>) => companiesApi.update(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: companyKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: companyKeys.lists() });
    },
  });
}

export function useVerifyCompany(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyCompanyInput) => companiesApi.verify(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: companyKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: companyKeys.lists() });
    },
  });
}

export function useInviteMember(companyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteMemberInput) => companiesApi.inviteMember(companyId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: companyKeys.members(companyId) });
    },
  });
}

export function useAcceptInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => companiesApi.acceptInvitation(token),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: companyKeys.myCompanies() });
      void qc.invalidateQueries({ queryKey: companyKeys.myMemberships() });
    },
  });
}

export function useRemoveMember(companyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => companiesApi.removeMember(companyId, userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: companyKeys.members(companyId) });
    },
  });
}
