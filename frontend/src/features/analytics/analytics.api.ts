import { api } from '@/lib/api/client';

export interface DashboardMetrics {
  kpis: {
    activeOperations: number;
    pendingAlerts: number;
    totalDebt: number;
    currency: string;
    containersInYard: number;
  };
  activityTimeline: Array<{
    id: string;
    date: string;
    text: string;
    type: 'document' | 'wms' | 'billing' | 'risk' | 'system';
  }>;
  operationsDistribution: {
    draft: number;
    in_transit: number;
    in_customs: number;
    completed: number;
  };
}

export const analyticsApi = {
  getDashboardMetrics: async (): Promise<DashboardMetrics> => {
    const { data } = await api.get('/analytics/dashboard');
    return data;
  }
};
