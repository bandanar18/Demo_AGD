import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { catalogApi, CatalogQueryDto, CreateServiceDto, UpdateServiceDto, CreateCategoryDto, UpdateCategoryDto } from './catalog.api';

// ────────────────────────────────────────────────────────────────────────────
// Query Keys
// ────────────────────────────────────────────────────────────────────────────

export const catalogKeys = {
  all: ['catalog'] as const,
  categories: () => [...catalogKeys.all, 'categories'] as const,
  services: (filters?: CatalogQueryDto) => [...catalogKeys.all, 'services', filters] as const,
  serviceDetails: () => [...catalogKeys.all, 'service'] as const,
  serviceDetail: (slug: string) => [...catalogKeys.serviceDetails(), slug] as const,
  serviceById: (id: string) => [...catalogKeys.all, 'service-by-id', id] as const,
};

// ────────────────────────────────────────────────────────────────────────────
// Queries
// ────────────────────────────────────────────────────────────────────────────

export function useCategories() {
  return useQuery({
    queryKey: catalogKeys.categories(),
    queryFn: () => catalogApi.getCategories(),
  });
}

export function useServices(filters?: CatalogQueryDto) {
  return useQuery({
    queryKey: catalogKeys.services(filters),
    queryFn: () => catalogApi.getServices(filters),
  });
}

export function useServiceBySlug(slug: string) {
  return useQuery({
    queryKey: catalogKeys.serviceDetail(slug),
    queryFn: () => catalogApi.getServiceBySlug(slug),
    enabled: !!slug,
  });
}

export function useServiceById(id: string) {
  return useQuery({
    queryKey: catalogKeys.serviceById(id),
    queryFn: () => catalogApi.getServiceById(id),
    enabled: !!id,
  });
}

// ────────────────────────────────────────────────────────────────────────────
// Mutations
// ────────────────────────────────────────────────────────────────────────────

export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateServiceDto) => catalogApi.createService(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: catalogKeys.services() });
    },
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateServiceDto }) => catalogApi.updateService(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: catalogKeys.services() });
      queryClient.invalidateQueries({ queryKey: catalogKeys.serviceDetails() });
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCategoryDto) => catalogApi.createCategory(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogKeys.categories() }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCategoryDto }) => catalogApi.updateCategory(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogKeys.categories() }),
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => catalogApi.deleteCategory(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogKeys.categories() }),
  });
}
