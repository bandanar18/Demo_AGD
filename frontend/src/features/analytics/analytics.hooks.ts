import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from './analytics.api';

export const analyticsKeys = {
  all: ['analytics'] as const,
  dashboard: () => [...analyticsKeys.all, 'dashboard'] as const,
};

export function useDashboardMetrics() {
  return useQuery({ 
    queryKey: analyticsKeys.dashboard(), 
    queryFn: analyticsApi.getDashboardMetrics 
  });
}
