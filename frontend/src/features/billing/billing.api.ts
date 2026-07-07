import { api } from '@/lib/api/client';

export interface InvoiceReference {
  id: number;
  importOperationId: number | null;
  exportOperationId: number | null;
  odooAccountMoveId: number;
  invoiceNumber: string | null;
  status: 'draft' | 'posted' | 'cancel';
  paymentState: 'not_paid' | 'in_payment' | 'paid' | 'partial';
  amountTotal: string;
  amountResidual: string;
  currency: string;
  createdAt: string;
}

export interface CommissionLine {
  id: number;
  orderLineId: number;
  commissionRuleId: number;
  baseAmount: string;
  commissionAmount: string;
  currencyCode: string;
  state: string;
  active: boolean;
}

export interface CommissionRule {
  id: number;
  code: string;
  name: string;
  calculationType: string;
  percentage: string | null;
  fixedAmount: string | null;
  active: boolean;
  priority: number;
}

export interface InvoicesPage {
  invoices: InvoiceReference[];
  total: number;
}

export interface OrderStatement {
  operationId: number;
  summary: { totalInvoiced: number; totalCommissions: number; currency: string };
  invoices: InvoiceReference[];
  commissions: CommissionLine[];
}

export interface PaymentReference {
  id: number;
  paymentRef: string;
  partnerId: number | null;
  invoiceId: number | null;
  operationId: number | null;
  amount: string;
  currency: string;
  paymentMethod: string;
  paymentDate: string | null;
  status: string; // pending, confirmed, rejected
  bankReference: string | null;
  receiptUrl: string | null;
  notes: string | null;
  confirmedBy: number | null;
  confirmedAt: string | null;
  createdAt: string;
}

export interface SettlementLine {
  id: number;
  settlementId: number;
  description: string;
  lineType: 'service' | 'commission' | 'adjustment' | 'deduction' | 'tax';
  quantity: string;
  unitPrice: string;
  total: string;
  referenceId: number | null;
  referenceType: string | null;
  createdAt: string;
}

export interface Settlement {
  id: number;
  settlementNumber: string;
  providerId: number;
  periodStart: string;
  periodEnd: string;
  totalRevenue: string;
  totalCommissions: string;
  totalAdjustments: string;
  totalNet: string;
  currency: string;
  status: 'draft' | 'submitted' | 'approved' | 'paid' | 'cancelled';
  notes: string | null;
  createdBy: number | null;
  approvedBy: number | null;
  approvedAt: string | null;
  paidAt: string | null;
  createdAt: string;
  lines?: SettlementLine[];
}

export interface SettlementsPage {
  settlements: Settlement[];
  total: number;
}

export const billingApi = {
  async getInvoices(params?: { limit?: number; offset?: number }): Promise<InvoicesPage> {
    const { data } = await api.get('/billing/invoices', { params });
    return data;
  },

  async getInvoiceById(id: number): Promise<InvoiceReference> {
    const { data } = await api.get(`/billing/invoices/${id}`);
    return data;
  },

  async getInvoicesByOperation(operationId: number): Promise<InvoiceReference[]> {
    const { data } = await api.get(`/billing/operations/${operationId}/invoices`);
    return data;
  },

  async getOrderStatement(operationId: number): Promise<OrderStatement> {
    const { data } = await api.get(`/billing/orders/${operationId}/statement`);
    return data;
  },

  async getCommissionRules(): Promise<CommissionRule[]> {
    const { data } = await api.get('/billing/commission-rules');
    return data;
  },

  // Payments
  async getPaymentsByInvoice(invoiceId: number): Promise<PaymentReference[]> {
    const { data } = await api.get(`/billing/invoices/${invoiceId}/payments`);
    return data;
  },

  async getPaymentsByOperation(operationId: number): Promise<PaymentReference[]> {
    const { data } = await api.get(`/billing/operations/${operationId}/payments`);
    return data;
  },

  async createPayment(payload: Partial<PaymentReference>): Promise<PaymentReference> {
    const { data } = await api.post('/billing/payments', payload);
    return data;
  },

  async confirmPayment(paymentId: number): Promise<PaymentReference> {
    const { data } = await api.patch(`/billing/payments/${paymentId}/confirm`);
    return data;
  },

  // Settlements
  async getSettlements(params?: { providerId?: number; status?: string; limit?: number; offset?: number }): Promise<SettlementsPage> {
    const { data } = await api.get('/billing/settlements', { params });
    return data;
  },

  async getSettlementById(id: number): Promise<Settlement> {
    const { data } = await api.get(`/billing/settlements/${id}`);
    return data;
  },

  async createSettlement(payload: {
    providerId: number;
    periodStart: string;
    periodEnd: string;
    currency?: string;
    notes?: string;
    lines?: Array<{ description: string; lineType?: string; quantity?: number; unitPrice: number }>;
  }): Promise<Settlement> {
    const { data } = await api.post('/billing/settlements', payload);
    return data;
  },

  async updateSettlementStatus(id: number, status: string): Promise<Settlement> {
    const { data } = await api.patch(`/billing/settlements/${id}/status`, { status });
    return data;
  },
};

