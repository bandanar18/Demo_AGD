export class InvoiceReferenceEntity {
  id: string;
  operationId: string; // Unified Operation ID for frontend simplicity
  odooAccountMoveId: string;
  invoiceNumber?: string;
  status: 'draft' | 'posted' | 'cancel';
  paymentState: 'not_paid' | 'in_payment' | 'paid' | 'partial' | 'reversed';
  amountTotal: number;
  amountResidual: number;
  currency: string;
  createdAt: Date;
}
