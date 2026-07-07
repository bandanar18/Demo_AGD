export class RiskRuleEntity {
  id: string;
  code: string;
  name: string;
  description?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  active: boolean;
  parameters: Record<string, any>;
}

export class RiskEvaluationEntity {
  id: string;
  uuid: string;
  importOperationId?: string;
  exportOperationId?: string;
  status: 'passed' | 'flagged' | 'error';
  summary?: string;
}

export class RiskAlertEntity {
  id: string;
  uuid: string;
  evaluationId: string;
  ruleId: string;
  status: 'active' | 'resolved' | 'ignored';
  detectedValue?: string;
  expectedValue?: string;
  resolutionNotes?: string;
  
  // For mocked relations
  rule?: RiskRuleEntity;
  operationId?: string;
}
