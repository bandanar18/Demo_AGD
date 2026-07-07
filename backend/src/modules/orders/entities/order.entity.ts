export class CartEntity {
  id: string;
  uuid: string;
  clientId: string;
  status: 'draft' | 'converted_to_rfq' | 'abandoned';
  notes?: string;
  metadata?: Record<string, any>;
  lines: CartLineEntity[];
}

export class CartLineEntity {
  id: string;
  uuid: string;
  cartId: string;
  serviceId: string;
  providerId: string;
  quantity: number;
  expectedDate?: string;
  specialRequirements?: string;
}

export class QuotationEntity {
  id: string;
  uuid: string;
  cartId?: string;
  clientId: string;
  providerId: string;
  referenceNumber: string;
  status: 'rfq' | 'quoted' | 'accepted' | 'rejected' | 'expired';
  currencyCode: string;
  totalAmount: number;
  validUntil?: string;
  clientNotes?: string;
  providerNotes?: string;
  lines: QuotationLineEntity[];
}

export class QuotationLineEntity {
  id: string;
  uuid: string;
  quotationId: string;
  serviceId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  expectedDate?: string;
  providerSlaNotes?: string;
}

export class OrderEntity {
  id: string;
  uuid: string;
  clientId: string;
  referenceNumber: string;
  status: 'draft' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  currencyCode: string;
  totalAmount: number;
  lines: OrderLineEntity[];
}

export class OrderLineEntity {
  id: string;
  uuid: string;
  orderId: string;
  quotationLineId?: string;
  serviceId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  taxAmount: number;
  total: number;
}

export class SuborderEntity {
  id: string;
  uuid: string;
  masterOrderId: string;
  providerId: string;
  quotationId?: string;
  referenceNumber: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  currencyCode: string;
  totalAmount: number;
  providerNotes?: string;
}
