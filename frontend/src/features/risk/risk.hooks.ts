import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { riskApi } from './risk.api';

export const riskKeys = {
  all: ['risk'] as const,
  alerts: () => [...riskKeys.all, 'alerts'] as const,
};

export function useAlerts() {
  return useQuery({ queryKey: riskKeys.alerts(), queryFn: riskApi.getAlerts });
}

export function useEvaluateOperation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: riskApi.evaluateOperation,
    onSuccess: () => qc.invalidateQueries({ queryKey: riskKeys.alerts() })
  });
}

export function useResolveAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: riskApi.resolveAlert,
    onSuccess: () => qc.invalidateQueries({ queryKey: riskKeys.alerts() })
  });
}
