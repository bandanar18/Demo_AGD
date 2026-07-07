import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { billingApi } from './billing.api';

export const billingKeys = {
  all: ['billing'] as const,
  invoices: (limit?: number, offset?: number) => [...billingKeys.all, 'invoices', limit, offset] as const,
  invoice: (id: number) => [...billingKeys.all, 'invoices', id] as const,
  invoicesByOp: (opId: number) => [...billingKeys.all, 'operations', opId, 'invoices'] as const,
  statement: (opId: number) => [...billingKeys.all, 'orders', opId, 'statement'] as const,
  rules: () => [...billingKeys.all, 'commission-rules'] as const,
  paymentsByInv: (invId: number) => [...billingKeys.all, 'invoices', invId, 'payments'] as const,
  paymentsByOp: (opId: number) => [...billingKeys.all, 'operations', opId, 'payments'] as const,
  settlements: (params?: object) => [...billingKeys.all, 'settlements', params] as const,
  settlement: (id: number) => [...billingKeys.all, 'settlements', id] as const,
};

export function useInvoices(limit = 50, offset = 0) {
  return useQuery({
    queryKey: billingKeys.invoices(limit, offset),
    queryFn: () => billingApi.getInvoices({ limit, offset }),
  });
}

export function useInvoicesByOperation(operationId: number | null) {
  return useQuery({
    queryKey: billingKeys.invoicesByOp(operationId!),
    queryFn: () => billingApi.getInvoicesByOperation(operationId!),
    enabled: !!operationId,
  });
}

export function useOrderStatement(operationId: number | null) {
  return useQuery({
    queryKey: billingKeys.statement(operationId!),
    queryFn: () => billingApi.getOrderStatement(operationId!),
    enabled: !!operationId,
  });
}

export function useCommissionRules() {
  return useQuery({
    queryKey: billingKeys.rules(),
    queryFn: billingApi.getCommissionRules,
  });
}

// ─── Payments ────────────────────────────────────────────────────────────────

export function usePaymentsByInvoice(invoiceId: number | null) {
  return useQuery({
    queryKey: billingKeys.paymentsByInv(invoiceId!),
    queryFn: () => billingApi.getPaymentsByInvoice(invoiceId!),
    enabled: !!invoiceId,
  });
}

export function usePaymentsByOperation(operationId: number | null) {
  return useQuery({
    queryKey: billingKeys.paymentsByOp(operationId!),
    queryFn: () => billingApi.getPaymentsByOperation(operationId!),
    enabled: !!operationId,
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof billingApi.createPayment>[0]) => billingApi.createPayment(data),
    onSuccess: (_, variables) => {
      if (variables.invoiceId) qc.invalidateQueries({ queryKey: billingKeys.paymentsByInv(variables.invoiceId) });
      if (variables.operationId) qc.invalidateQueries({ queryKey: billingKeys.paymentsByOp(variables.operationId) });
    },
  });
}

export function useConfirmPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => billingApi.confirmPayment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: billingKeys.all });
    },
  });
}

// ─── Settlements ─────────────────────────────────────────────────────────────

export function useSettlements(params?: { providerId?: number; status?: string; limit?: number; offset?: number }) {
  return useQuery({
    queryKey: billingKeys.settlements(params),
    queryFn: () => billingApi.getSettlements(params),
  });
}

export function useSettlementById(id: number | null) {
  return useQuery({
    queryKey: billingKeys.settlement(id!),
    queryFn: () => billingApi.getSettlementById(id!),
    enabled: !!id,
  });
}

export function useCreateSettlement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof billingApi.createSettlement>[0]) => billingApi.createSettlement(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: billingKeys.all }),
  });
}

export function useUpdateSettlementStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => billingApi.updateSettlementStatus(id, status),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: billingKeys.settlement(id) });
      qc.invalidateQueries({ queryKey: billingKeys.settlements() });
    },
  });
}
