export class ImportOperationEntity {
  id: string;
  uuid: string;
  orderId: string;
  clientId: string;
  customsAgentId?: string;
  referenceNumber: string;
  status: 'draft' | 'document_review' | 'customs_clearance' | 'in_transit' | 'received_agd' | 'completed' | 'cancelled';
  originCountry?: string;
  destinationCountry?: string;
  expectedArrivalDate?: string;
  metadata?: Record<string, any>;
}

export class ExportOperationEntity {
  id: string;
  uuid: string;
  orderId: string;
  clientId: string;
  customsAgentId?: string;
  referenceNumber: string;
  status: 'draft' | 'document_review' | 'customs_clearance' | 'in_transit' | 'shipped' | 'completed' | 'cancelled';
  originCountry?: string;
  destinationCountry?: string;
  expectedDepartureDate?: string;
  metadata?: Record<string, any>;
}

export class TimelineEventEntity {
  id: string;
  importOperationId?: string;
  exportOperationId?: string;
  actorId: string;
  eventType: string;
  description: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export class IrAttachmentEntity {
  id: string;
  name: string;
  description?: string;
  type: 'url' | 'binary';
  url?: string;
  mimetype?: string;
  fileSize?: number;
}

export class CustomsDocumentEntity {
  id: string;
  uuid: string;
  importOperationId?: string;
  exportOperationId?: string;
  documentType: string;
  referenceNumber?: string;
  attachmentId?: string;
  status: 'missing' | 'uploaded' | 'under_review' | 'approved' | 'rejected';
  isOfficial: boolean;
  attachment?: IrAttachmentEntity;
}
