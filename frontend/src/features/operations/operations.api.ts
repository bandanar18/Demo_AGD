import { api } from '@/lib/api/client';

export interface LogisticsCase {
  id: number;
  furCode: string;
  operationType: string;
  status: string;
  clientPartnerId: number;
  portOfLoading: string | null;
  portOfDischarge: string | null;
  incoterm: string | null;
  eta: string | null;
  etd: string | null;
  cargoDetails: Record<string, any>;
  siduneaState: string | null;
  importOperationId: number | null;
  exportOperationId: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  // joined
  timeline?: CaseTimelineEvent[];
  semaphore?: CaseSemaphore | null;
  softLocks?: SoftLock[];
  checklist?: DocumentChecklistItem[];
}

export interface CaseTimelineEvent {
  id: number;
  caseId: number;
  eventType: string;
  title: string;
  description: string | null;
  actorName: string | null;
  module: string | null;
  occurredAt: string;
}

export interface CaseSemaphore {
  id: number;
  caseId: number;
  status: string;
  reasons: any[];
  recommendations: any[];
  gateOutReady: boolean;
}

export interface SoftLock {
  id: number;
  caseId: number;
  status: string;
  reason: string | null;
  severity: string | null;
  sourceModule: string | null;
}

export interface DocumentChecklistItem {
  id: number;
  documentTypeCode: string;
  mandatory: boolean;
  validationState: string;
  validatedAt: string | null;
  remarks: string | null;
  // joined from customs_document + ir_attachment
  documentStatus?: string | null;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
}

export interface DiscrepancyAudit {
  id: number;
  itemId: number;
  modifiedBy: string;
  modificationReason: string | null;
  oldValue: Record<string, any> | null;
  newValue: Record<string, any> | null;
  createdAt: string;
}

export interface DiscrepancyItem {
  id: number;
  matrixId: number;
  fieldName: string;
  siduneaValue: string | null;
  agdValue: string | null;
  resultType: string;
  impact: string | null;
  severityLevel: number;
  expectedQuantity: number | null;
  observedQuantity: number | null;
  expectedWeight: number | null;
  observedWeight: number | null;
  stageValues: Record<string, string>;
  sourceDocument: string | null;
  responsibleRole: string | null;
  resolutionStatus: string;
  actionRecommended: string | null;
  remarks: string | null;

  // Novedades para Individual Record
  ruleBroken: string | null;
  probableCause: string | null;
  immediateAction: string | null;
  approverName: string | null;
  deadlineDate: string | null;
  evidenceList: any[];
  checklistStatus: Record<string, boolean>;
  auditLog?: DiscrepancyAudit[];

  createdAt: string;
}

export interface DiscrepancyMatrix {
  id: number;
  matrixNumber: string;
  operationId: number | null;
  customsOffice: string | null;
  vesselName: string | null;
  voyageNumber: string | null;
  manifestNumber: string | null;
  blNumber: string | null;
  duaNumber: string | null;
  consigneeName: string | null;
  containerId: string | null;
  containerType: string | null;
  responsibleUserId: number | null;
  status: string;
  createdAt: string;
  items?: DiscrepancyItem[];
}

export interface ImportOperation {
  id: number;
  operationNumber: string;
  status: string;
  clientPartnerId: number;
  portOfLoading: string | null;
  portOfDischarge: string | null;
  eta: string | null;
  cargoDetails: Record<string, any>;
  siduneaState: string | null;
  hsCodeId?: number | null;
  createdAt: string;
  type?: 'import';
  checklist?: DocumentChecklistItem[];
}

export interface ExportOperation {
  id: number;
  operationNumber: string;
  status: string;
  clientPartnerId: number;
  portOfLoading: string | null;
  portOfDestination: string | null;
  etd: string | null;
  cargoDetails: Record<string, any>;
  bookingNumber: string | null;
  createdAt: string;
  type?: 'export';
  checklist?: DocumentChecklistItem[];
}

export const operationsApi = {
  async getCases(): Promise<LogisticsCase[]> {
    const { data } = await api.get('/operations/cases');
    return data;
  },

  async getCaseById(id: number): Promise<LogisticsCase> {
    const { data } = await api.get(`/operations/cases/${id}`);
    return data;
  },

  async getOperations(type: 'import' | 'export'): Promise<(ImportOperation | ExportOperation)[]> {
    const { data } = await api.get(`/operations/${type}`);
    return data;
  },

  async getOperationById(id: string): Promise<ImportOperation | ExportOperation> {
    const { data } = await api.get(`/operations/${id}`);
    return data;
  },

  async validateDocument(operationId: string, docId: string, payload: { action: 'approved' | 'rejected'; notes?: string }) {
    const { data } = await api.patch(`/operations/${operationId}/documents/${docId}/validate`, payload);
    return data;
  },

  async assignHsCode(operationId: string, hsCodeId: number) {
    const { data } = await api.patch(`/operations/${operationId}/hs-code`, { hsCodeId });
    return data;
  },

  async getDiscrepancyMatrices(): Promise<DiscrepancyMatrix[]> {
    const { data } = await api.get('/operations/discrepancies/matrices');
    return data;
  },

  async getDiscrepancyMatrixById(id: number): Promise<DiscrepancyMatrix> {
    const { data } = await api.get(`/operations/discrepancies/matrices/${id}`);
    return data;
  },

  async updateDiscrepancyMatrixStatus(id: number, status: string): Promise<DiscrepancyMatrix> {
    const { data } = await api.patch(`/operations/discrepancies/matrices/${id}/status`, { status });
    return data;
  }
};
