import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from './orders.api';

export const ordersKeys = {
  all: ['orders'] as const,
  cart: () => [...ordersKeys.all, 'cart'] as const,
  clientQuotations: () => [...ordersKeys.all, 'quotations', 'client'] as const,
  providerQuotations: () => [...ordersKeys.all, 'quotations', 'provider'] as const,
  quotation: (id: string) => [...ordersKeys.all, 'quotations', id] as const,
  documentRequirements: (quotationId: string, operationType: string) => [...ordersKeys.all, 'document-requirements', quotationId, operationType] as const,
  processStatuses: (quotationId: string) => [...ordersKeys.all, 'process-statuses', quotationId] as const,
  quotationDocs: (id: string) => [...ordersKeys.all, 'quotations', id, 'docs'] as const,
  quotationPayments: (id: string) => [...ordersKeys.all, 'quotations', id, 'payments'] as const,
  clientOrders: () => [...ordersKeys.all, 'orders', 'client'] as const,
  providerSuborders: () => [...ordersKeys.all, 'suborders', 'provider'] as const,
};

export function useCart() {
  return useQuery({
    queryKey: ordersKeys.cart(),
    queryFn: () => ordersApi.getCart(),
  });
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => ordersApi.addToCart(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordersKeys.cart() })
  });
}

export function useRequestQuotation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: import('./orders.api').RequestQuotationDto) => ordersApi.requestQuotation(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ordersKeys.clientQuotations() });
    },
  });
}

export function useClientQuotations() {
  return useQuery({
    queryKey: ordersKeys.clientQuotations(),
    queryFn: () => ordersApi.getClientQuotations(),
  });
}

export function useProviderQuotations() {
  return useQuery({
    queryKey: ordersKeys.providerQuotations(),
    queryFn: () => ordersApi.getProviderQuotations(),
  });
}

export function useQuotationById(id: string) {
  return useQuery({
    queryKey: ordersKeys.quotation(id),
    queryFn: () => ordersApi.getQuotationById(id),
    enabled: !!id
  });
}

export function useDocumentRequirements(quotationId?: string, operationType?: import('./orders.api').OperationType) {
  return useQuery({
    queryKey: ordersKeys.documentRequirements(quotationId ?? '', operationType ?? ''),
    queryFn: () => ordersApi.getQuotationDocumentRequirements(quotationId!, operationType!),
    enabled: !!quotationId && !!operationType,
  });
}

export function useQuotationProcessStatuses(quotationId?: string) {
  return useQuery({
    queryKey: ordersKeys.processStatuses(quotationId ?? ''),
    queryFn: () => ordersApi.getQuotationProcessStatuses(quotationId!),
    enabled: !!quotationId,
  });
}

export function useUpdateQuotationProcessStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, statusKey, notes }: { id: string; statusKey: string; notes?: string }) =>
      ordersApi.updateQuotationProcessStatus(id, statusKey, notes),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ordersKeys.quotation(id) });
      qc.invalidateQueries({ queryKey: ordersKeys.providerQuotations() });
      qc.invalidateQueries({ queryKey: ordersKeys.clientQuotations() });
    },
  });
}

export function useUpdateQuotationPrice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: any }) => ordersApi.updateQuotationPrice(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ordersKeys.providerQuotations() });
      qc.invalidateQueries({ queryKey: ordersKeys.quotation(id) });
    }
  });
}

export function useAcceptQuotation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, clientNotes }: { id: string, clientNotes?: string }) => ordersApi.acceptQuotation(id, clientNotes),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ordersKeys.clientQuotations() });
      qc.invalidateQueries({ queryKey: ordersKeys.quotation(id) });
      qc.invalidateQueries({ queryKey: ordersKeys.clientOrders() });
    }
  });
}

export function useRegisterQuotationPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { paymentMethod?: string; referenceNumber?: string; notes?: string; simulated?: boolean } }) =>
      ordersApi.registerQuotationPayment(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ordersKeys.quotation(id) });
      qc.invalidateQueries({ queryKey: ordersKeys.quotationPayments(id) });
      qc.invalidateQueries({ queryKey: ordersKeys.clientOrders() });
      qc.invalidateQueries({ queryKey: ordersKeys.clientQuotations() });
    },
  });
}

export function useQuotationPayments(id?: string) {
  return useQuery({
    queryKey: ordersKeys.quotationPayments(id ?? ''),
    queryFn: () => ordersApi.getQuotationPayments(id!),
    enabled: !!id,
  });
}

export function useConfirmQuotationPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) => ordersApi.confirmQuotationPayment(id, paymentId),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ordersKeys.quotationPayments(id) });
      qc.invalidateQueries({ queryKey: ordersKeys.quotation(id) });
      qc.invalidateQueries({ queryKey: ordersKeys.clientOrders() });
    },
  });
}

export function useUploadQuotationDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      quotationId, file, docType, docLabel,
    }: { quotationId: string; file: File; docType: string; docLabel: string }) =>
      ordersApi.uploadQuotationDocument(quotationId, file, docType, docLabel),
    onSuccess: (_, { quotationId }) => {
      qc.invalidateQueries({ queryKey: ordersKeys.quotation(quotationId) });
      qc.invalidateQueries({ queryKey: ordersKeys.quotationDocs(quotationId) });
    },
  });
}

export function useQuotationDocuments(id: string) {
  return useQuery({
    queryKey: ordersKeys.quotationDocs(id),
    queryFn: () => ordersApi.getQuotationDocuments(id),
    enabled: !!id,
  });
}

export function useUpdateQuotationDocumentStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      quotationId, docId, status, rejectionReason,
    }: { quotationId: string; docId: string; status: 'approved' | 'rejected'; rejectionReason?: string }) =>
      ordersApi.updateQuotationDocumentStatus(quotationId, docId, { status, rejectionReason }),
    onSuccess: (_, { quotationId }) => {
      qc.invalidateQueries({ queryKey: ordersKeys.quotation(quotationId) });
      qc.invalidateQueries({ queryKey: ordersKeys.quotationDocs(quotationId) });
    },
  });
}

export function useClientOrders() {
  return useQuery({
    queryKey: ordersKeys.clientOrders(),
    queryFn: () => ordersApi.getClientOrders(),
  });
}

export function useProviderSuborders() {
  return useQuery({
    queryKey: ordersKeys.providerSuborders(),
    queryFn: () => ordersApi.getProviderSuborders(),
  });
}
