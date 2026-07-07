import { api } from '@/lib/api/client';
import type { PaymentPolicy } from '@/features/catalog/payment-policy';

export type OperationType = 'import' | 'export' | 'transit' | 'reexport' | 'bonded_storage';
export type QuotationState = 'draft' | 'requested' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'cancelled';
export type OrderState = 'draft' | 'confirmed' | 'in_progress' | 'observed' | 'completed' | 'cancelled';

export interface QuotationLine {
  id: string;
  serviceId: string;
  providerId: string;
  quantity: string;
  unitPrice: string;
  subtotal: string;
  taxAmount: string;
  conditions: Record<string, any>;
  paymentPolicy?: PaymentPolicy | null;
}

export interface QuotationDocument {
  id: string;
  quotationId: string;
  docType: string;
  docLabel: string;
  originalName: string;
  url: string;
  mimeType: string;
  fileSize: number;
  status: 'uploaded' | 'approved' | 'rejected';
  rejectionReason?: string | null;
  createdAt: string;
}

export type DocumentParty = 'client' | 'agent';

export interface DocumentRequirement {
  type: string;
  label: string;
  required: boolean;
  /** Parte responsable: 'client' (insumos del cliente) o 'agent' (entregables del agente aduanal). */
  party?: DocumentParty;
}

export interface ProcessStatus {
  statusKey: string;
  label: string;
  color: string;
  isFinal: boolean;
  sortOrder: number;
}

export interface RegisteredQuotationPayment {
  id: string;
  status: string;
  amount: string;
  currency: string;
  paymentMethod: string;
  referenceNumber: string | null;
  notes: string | null;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
  createdAt: string;
}

export interface Quotation {
  id: string;
  uuid: string;
  quotationNumber: string;
  clientPartnerId: string;
  clientName?: string | null;
  operationType: OperationType;
  state: QuotationState;
  currencyCode: string;
  amountUntaxed: string;
  amountTax: string;
  amountTotal: string;
  validUntil: string | null;
  cargoSummary: Record<string, any>;
  origin: Record<string, any>;
  destination: Record<string, any>;
  notes: string | null;
  createdAt: string;
  lines: QuotationLine[];
  documents?: QuotationDocument[];
  currentProcessStatusKey?: string | null;
}

export interface LogisticsOrder {
  id: string;
  uuid: string;
  orderNumber: string;
  clientPartnerId: string;
  operationType: OperationType;
  state: OrderState;
  currencyCode: string;
  amountTotal: string;
  paymentState: string;
  notes: string | null;
  createdAt: string;
  lines?: OrderLine[];
  suborders?: ProviderSuborder[];
}

export interface OrderLine {
  id: string;
  serviceId: string;
  serviceName: string | null;
  quantity: string;
  unitPrice: string;
  subtotal: string;
  taxAmount: string;
  total: string;
}

export interface ProviderSuborder {
  id: string;
  suborderNumber: string;
  orderId: string;
  providerId: string;
  providerName?: string | null;
  state: SuborderState;
  amountTotal: string;
  currencyCode: string;
  acceptedAt?: string | null;
  completedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  lines?: OrderLine[];
}

export type SuborderState = 'pending' | 'accepted' | 'scheduled' | 'in_progress' | 'completed' | 'rejected' | 'cancelled';

export interface RequestQuotationDto {
  serviceId: string;
  providerId: string;
  operationType: OperationType;
  quantity?: number;
  cargoSummary?: Record<string, any>;
  origin?: Record<string, any>;
  destination?: Record<string, any>;
  notes?: string;
}

export const ordersApi = {
  // Cart
  async getCart() {
    const { data } = await api.get('/cart');
    return data;
  },
  async addToCart(payload: { serviceId: string; providerId: string; quantity: number }) {
    const { data } = await api.post('/cart/items', payload);
    return data;
  },

  // Quotations
  async requestQuotation(dto: RequestQuotationDto): Promise<Quotation> {
    const { data } = await api.post<Quotation>('/quotations/request', dto);
    return data;
  },
  async getClientQuotations(): Promise<Quotation[]> {
    const { data } = await api.get<Quotation[]>('/quotations/client');
    return data;
  },
  async getProviderQuotations(): Promise<Quotation[]> {
    const { data } = await api.get<Quotation[]>('/quotations/provider');
    return data;
  },
  async getQuotationById(id: string): Promise<Quotation> {
    const { data } = await api.get<Quotation>(`/quotations/${id}`);
    return data;
  },
  async getDocumentRequirements(operationType: OperationType): Promise<DocumentRequirement[]> {
    const { data } = await api.get<DocumentRequirement[]>(`/quotations/document-requirements/${operationType}`);
    return data;
  },
  async getQuotationDocumentRequirements(quotationId: string, operationType: OperationType): Promise<DocumentRequirement[]> {
    try {
      const { data } = await api.get<DocumentRequirement[]>(`/quotations/${quotationId}/document-requirements`);
      return data;
    } catch {
      return this.getDocumentRequirements(operationType);
    }
  },
  async getQuotationProcessStatuses(quotationId: string): Promise<ProcessStatus[]> {
    const { data } = await api.get<ProcessStatus[]>(`/quotations/${quotationId}/process-statuses`);
    return data;
  },
  async updateQuotationProcessStatus(id: string, statusKey: string, notes?: string): Promise<Quotation> {
    const { data } = await api.patch<Quotation>(`/quotations/${id}/process-status`, { statusKey, notes });
    return data;
  },
  async updateQuotationPrice(id: string, payload: {
    lines: Array<{ lineId: string; unitPrice: number; taxAmount?: number; conditions?: Record<string, any> }>;
    providerNotes?: string;
    validUntil?: string;
  }): Promise<Quotation> {
    const { data } = await api.patch<Quotation>(`/quotations/${id}/quote`, payload);
    return data;
  },
  async acceptQuotation(id: string, clientNotes?: string) {
    const { data } = await api.post(`/quotations/${id}/accept`, { clientNotes });
    return data;
  },
  async registerQuotationPayment(id: string, payload: { paymentMethod?: string; referenceNumber?: string; notes?: string; simulated?: boolean }): Promise<RegisteredQuotationPayment> {
    const { data } = await api.post<RegisteredQuotationPayment>(`/quotations/${id}/pay`, payload);
    return data;
  },
  async getQuotationPayments(id: string): Promise<RegisteredQuotationPayment[]> {
    const { data } = await api.get<RegisteredQuotationPayment[]>(`/quotations/${id}/payments`);
    return data;
  },
  async confirmQuotationPayment(id: string, paymentId: string): Promise<RegisteredQuotationPayment> {
    const { data } = await api.patch<RegisteredQuotationPayment>(`/quotations/${id}/payments/${paymentId}/confirm`);
    return data;
  },

  // Documents
  async uploadQuotationDocument(
    quotationId: string,
    file: File,
    docType: string,
    docLabel: string,
  ): Promise<QuotationDocument> {
    const form = new FormData();
    form.append('file', file);
    form.append('docType', docType);
    form.append('docLabel', docLabel);
    const { data } = await api.post<QuotationDocument>(
      `/quotations/${quotationId}/documents`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data;
  },
  async getQuotationDocuments(quotationId: string): Promise<QuotationDocument[]> {
    const { data } = await api.get<QuotationDocument[]>(`/quotations/${quotationId}/documents`);
    return data;
  },
  async updateQuotationDocumentStatus(
    quotationId: string,
    docId: string,
    payload: { status: 'approved' | 'rejected'; rejectionReason?: string },
  ): Promise<QuotationDocument> {
    const { data } = await api.patch<QuotationDocument>(`/quotations/${quotationId}/documents/${docId}/status`, payload);
    return data;
  },

  // Orders
  async getClientOrders(): Promise<LogisticsOrder[]> {
    const { data } = await api.get<LogisticsOrder[]>('/orders/client');
    return data;
  },
  async getOrderById(id: string): Promise<LogisticsOrder> {
    const { data } = await api.get<LogisticsOrder>(`/orders/${id}`);
    return data;
  },
  async getProviderSuborders(): Promise<ProviderSuborder[]> {
    const { data } = await api.get<ProviderSuborder[]>('/suborders/provider');
    return data;
  },
  async getSuborderById(id: string): Promise<ProviderSuborder> {
    const { data } = await api.get<ProviderSuborder>(`/suborders/${id}`);
    return data;
  },
  async updateSuborderState(id: string, state: SuborderState, notes?: string): Promise<ProviderSuborder> {
    const { data } = await api.patch<ProviderSuborder>(`/suborders/${id}/state`, { state, notes });
    return data;
  },
  async cancelQuotation(id: string): Promise<Quotation> {
    const { data } = await api.post<Quotation>(`/quotations/${id}/cancel`, {});
    return data;
  },
};
