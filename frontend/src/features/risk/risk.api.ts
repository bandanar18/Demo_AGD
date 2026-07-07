import { api } from '@/lib/api/client';

export interface RiskAlert {
  id: string;
  operationId: number;
  status: 'active' | 'resolved' | 'ignored';
  ruleCode: string;
  ruleName: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
  detectedValue: string;
  expectedValue: string;
  description: string;
  resolutionNotes?: string;
  resolvedBy?: number;
  createdAt: string;
}

export interface EvaluationResult {
  success: boolean;
  operationId: number;
  status: 'passed' | 'flagged';
  alertsGenerated: number;
  alerts: RiskAlert[];
}

export const riskApi = {
  getAlerts: async (): Promise<RiskAlert[]> => {
    const { data } = await api.get('/risk/alerts');
    return data;
  },
  evaluateOperation: async (operationId: string): Promise<EvaluationResult> => {
    const { data } = await api.post(`/risk/operations/${operationId}/evaluate`);
    return data;
  },
  resolveAlert: async (payload: {
    alertId: string;
    notes: string;
    action: 'resolved' | 'ignored';
  }): Promise<RiskAlert> => {
    const { alertId, ...body } = payload;
    const { data } = await api.post(`/risk/alerts/${alertId}/resolve`, body);
    return data;
  },
};
