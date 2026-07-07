export type DocumentParty = 'client' | 'agent';

export interface DocumentRequirement {
  type: string;
  label: string;
  required: boolean;
  /**
   * Parte responsable de aportar el documento:
   * - 'client': insumos que entrega el importador/exportador.
   * - 'agent': entregables que produce el agente aduanal / proveedor (DUA, liquidación, levante).
   */
  party: DocumentParty;
}

// Documentos que el CLIENTE entrega como insumo del expediente.
export const DOCUMENT_REQUIREMENTS: Record<string, DocumentRequirement[]> = {
  import: [
    { type: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true, party: 'client' },
    { type: 'commercial_invoice', label: 'Factura comercial', required: true, party: 'client' },
    { type: 'packing_list', label: 'Lista de empaque (Packing List)', required: true, party: 'client' },
    { type: 'certificate_origin', label: 'Certificado de origen', required: false, party: 'client' },
    { type: 'phytosanitary', label: 'Certificado fitosanitario', required: false, party: 'client' },
    { type: 'import_license', label: 'Licencia de importacion (SIRE)', required: false, party: 'client' },
    { type: 'customs_power', label: 'Poder notariado para aduana', required: false, party: 'client' },
  ],
  export: [
    { type: 'commercial_invoice', label: 'Factura comercial', required: true, party: 'client' },
    { type: 'packing_list', label: 'Lista de empaque (Packing List)', required: true, party: 'client' },
    { type: 'certificate_origin', label: 'Certificado de origen', required: true, party: 'client' },
    { type: 'export_license', label: 'Permiso / licencia de exportacion', required: false, party: 'client' },
    { type: 'phytosanitary', label: 'Certificado fitosanitario', required: false, party: 'client' },
    { type: 'customs_power', label: 'Poder notariado para aduana', required: false, party: 'client' },
  ],
  transit: [
    { type: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true, party: 'client' },
    { type: 'transit_declaration', label: 'Declaracion de transito', required: true, party: 'client' },
    { type: 'commercial_invoice', label: 'Factura comercial', required: false, party: 'client' },
    { type: 'packing_list', label: 'Lista de empaque (Packing List)', required: false, party: 'client' },
    { type: 'customs_power', label: 'Poder notariado para aduana', required: false, party: 'client' },
  ],
  reexport: [
    { type: 'original_import_doc', label: 'Declaracion de importacion original', required: true, party: 'client' },
    { type: 'commercial_invoice', label: 'Factura comercial', required: true, party: 'client' },
    { type: 'packing_list', label: 'Lista de empaque (Packing List)', required: true, party: 'client' },
    { type: 'certificate_origin', label: 'Certificado de origen', required: false, party: 'client' },
    { type: 'customs_power', label: 'Poder notariado para aduana', required: false, party: 'client' },
  ],
  bonded_storage: [
    { type: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true, party: 'client' },
    { type: 'commercial_invoice', label: 'Factura comercial', required: true, party: 'client' },
    { type: 'packing_list', label: 'Lista de empaque (Packing List)', required: true, party: 'client' },
    { type: 'warehouse_auth', label: 'Autorizacion de deposito aduanero', required: false, party: 'client' },
    { type: 'customs_power', label: 'Poder notariado para aduana', required: false, party: 'client' },
  ],
};

// Entregables que produce el AGENTE ADUANAL (no los sube el cliente).
const COMMON_AGENT_DELIVERABLES: DocumentRequirement[] = [
  { type: 'customs_declaration', label: 'Declaracion aduanera (DUA)', required: false, party: 'agent' },
  { type: 'tax_assessment', label: 'Planilla de liquidacion de tributos', required: false, party: 'agent' },
  { type: 'release_order', label: 'Pase de salida / autorizacion de levante', required: false, party: 'agent' },
];

export const AGENT_DELIVERABLES: Record<string, DocumentRequirement[]> = {
  import: COMMON_AGENT_DELIVERABLES,
  export: [
    { type: 'customs_declaration', label: 'Declaracion aduanera de exportacion (DUA)', required: false, party: 'agent' },
    { type: 'export_clearance', label: 'Certificado de salida / levante de exportacion', required: false, party: 'agent' },
  ],
  transit: COMMON_AGENT_DELIVERABLES,
  reexport: COMMON_AGENT_DELIVERABLES,
  bonded_storage: COMMON_AGENT_DELIVERABLES,
};

function clientRequirements(operationType: string): DocumentRequirement[] {
  return DOCUMENT_REQUIREMENTS[operationType] ?? DOCUMENT_REQUIREMENTS.import;
}

function agentRequirements(operationType: string): DocumentRequirement[] {
  return AGENT_DELIVERABLES[operationType] ?? AGENT_DELIVERABLES.import;
}

/** Requisitos completos (insumos del cliente + entregables del agente) para una operación. */
export function getRequirements(operationType: string): DocumentRequirement[] {
  return [...clientRequirements(operationType), ...agentRequirements(operationType)];
}

/** Devuelve la parte responsable de un tipo de documento, o null si no es un requisito conocido. */
export function findRequirementParty(operationType: string, type: string): DocumentParty | null {
  const match = getRequirements(operationType).find((r) => r.type === type);
  return match?.party ?? null;
}
