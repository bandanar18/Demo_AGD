// Plantillas de servicio derivadas de PLANTILLAS_SERVICIOS.md (matriz SIDUNEA).
// Rellenan los 3 bloques del asistente de publicación: estados, documentos
// requeridos/opcionales y entregables. Son una BASE editable: el proveedor puede
// agregar o quitar filas en los pasos siguientes.

export interface ServiceTemplateStatus {
  statusKey: string;
  label: string;
  color: 'grey' | 'yellow' | 'blue' | 'green' | 'red';
  isFinal: boolean;
}

export interface ServiceTemplateDoc {
  typeKey: string;
  label: string;
  required: boolean; // true = requerido (cliente), false = opcional (cliente)
}

export interface ServiceTemplateDeliverable {
  label: string;
  description: string;
}

export interface ServiceTemplate {
  key: string;
  name: string;            // nombre sugerido del servicio
  group: string;           // agrupación para el selector
  categorySlug?: string;   // categoría sugerida (se intenta autoseleccionar)
  recommendedFor?: string[]; // patrones de rol recomendados (regex parcial, minúsculas)
  description: string;     // descripción sugerida
  estados: ServiceTemplateStatus[];
  docInputs: ServiceTemplateDoc[];
  deliverables: ServiceTemplateDeliverable[];
}

export const SERVICE_TEMPLATES: ServiceTemplate[] = [
  // 1. Gestión Aduanal / Despacho (DUA)
  {
    key: 'customs_clearance',
    name: 'Agenciamiento Aduanal de Importación',
    group: 'Aduana',
    categorySlug: 'gestion-aduanal',
    recommendedFor: ['customs_agent', 'agente_aduanal', 'aduana', 'aduanal'],
    description: 'Gestión integral del despacho aduanero: presentación de la DUA ante SENIAT, liquidación de tributos y obtención del levante.',
    estados: [
      { statusKey: 'draft', label: 'Borrador', color: 'grey', isFinal: false },
      { statusKey: 'pre_validated', label: 'Pre-validado', color: 'yellow', isFinal: false },
      { statusKey: 'submitted', label: 'Enviado a SENIAT', color: 'blue', isFinal: false },
      { statusKey: 'in_process', label: 'En trámite', color: 'blue', isFinal: false },
      { statusKey: 'channel_assigned', label: 'Canal asignado (Verde/Amarillo/Rojo)', color: 'yellow', isFinal: false },
      { statusKey: 'settled', label: 'Liquidado', color: 'blue', isFinal: false },
      { statusKey: 'released', label: 'Levante autorizado', color: 'green', isFinal: false },
      { statusKey: 'closed', label: 'Cerrado', color: 'green', isFinal: true },
      { statusKey: 'rejected', label: 'Rechazado / Observado', color: 'red', isFinal: true },
    ],
    docInputs: [
      { typeKey: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true },
      { typeKey: 'commercial_invoice', label: 'Factura comercial', required: true },
      { typeKey: 'packing_list', label: 'Lista de empaque (Packing List)', required: true },
      { typeKey: 'customs_power', label: 'Poder notariado para aduana', required: true },
      { typeKey: 'certificate_origin', label: 'Certificado de origen', required: false },
      { typeKey: 'phytosanitary', label: 'Certificado fitosanitario', required: false },
      { typeKey: 'import_license', label: 'Licencia de importación (SIRE)', required: false },
    ],
    deliverables: [
      { label: 'Declaración aduanera (DUA)', description: 'Declaración Única de Aduanas presentada ante SENIAT' },
      { label: 'Planilla de liquidación de tributos', description: 'Determinación y liquidación de impuestos' },
      { label: 'Pase de salida / levante', description: 'Autorización de retiro de la mercancía' },
    ],
  },

  // 2. Transporte Terrestre
  {
    key: 'ground_transport',
    name: 'Transporte Terrestre de Carga',
    group: 'Transporte',
    categorySlug: 'transporte-terrestre',
    recommendedFor: ['carrier', 'transportista', 'transporte', 'driver', 'dispatcher'],
    description: 'Transporte terrestre de contenedores y carga general con seguimiento de la unidad desde el origen hasta la entrega.',
    estados: [
      { statusKey: 'scheduled', label: 'Programado', color: 'grey', isFinal: false },
      { statusKey: 'assigned', label: 'Asignado (unidad + chofer)', color: 'yellow', isFinal: false },
      { statusKey: 'en_route', label: 'En ruta', color: 'blue', isFinal: false },
      { statusKey: 'at_destination', label: 'En destino', color: 'blue', isFinal: false },
      { statusKey: 'unloaded', label: 'Descargado', color: 'blue', isFinal: false },
      { statusKey: 'completed', label: 'Completado / Entregado', color: 'green', isFinal: true },
      { statusKey: 'cancelled', label: 'Cancelado', color: 'red', isFinal: true },
    ],
    docInputs: [
      { typeKey: 'transport_order', label: 'Orden de transporte / carga', required: true },
      { typeKey: 'vehicle_data', label: 'Datos del vehículo (placa, tipo)', required: true },
      { typeKey: 'driver_data', label: 'Datos del chofer (cédula, licencia)', required: true },
      { typeKey: 'cargo_ref', label: 'BL / Guía de carga', required: true },
      { typeKey: 'cargo_insurance', label: 'Póliza de seguro de carga', required: false },
      { typeKey: 'special_permit', label: 'Permiso de carga especial / sobredimensionada', required: false },
    ],
    deliverables: [
      { label: 'Guía de despacho', description: 'Documento de salida de la mercancía' },
      { label: 'Comprobante de entrega (POD)', description: 'Acuse de recepción firmado en destino' },
      { label: 'Ticket de pesaje', description: 'Peso bruto / tara / neto de la unidad' },
    ],
  },

  // 3. Almacenaje y Custodia (AGD / WMS)
  {
    key: 'warehousing',
    name: 'Almacenaje y Custodia AGD',
    group: 'Almacén / Patio',
    categorySlug: 'almacenaje-agd',
    recommendedFor: ['warehouse', 'wms', 'almacen', 'agd_agent', 'almacenes'],
    description: 'Recepción, custodia y despacho de mercancía en recinto de almacén general de depósito, con control de inventario y ubicación.',
    estados: [
      { statusKey: 'scheduled', label: 'Programado', color: 'grey', isFinal: false },
      { statusKey: 'received', label: 'Recibido / Conforme', color: 'blue', isFinal: false },
      { statusKey: 'stored', label: 'Almacenado', color: 'blue', isFinal: false },
      { statusKey: 'reserved', label: 'Reservado para despacho', color: 'yellow', isFinal: false },
      { statusKey: 'dispatched', label: 'Despachado', color: 'green', isFinal: false },
      { statusKey: 'closed', label: 'Cerrado', color: 'green', isFinal: true },
      { statusKey: 'rejected', label: 'Rechazado / No conforme', color: 'red', isFinal: false },
    ],
    docInputs: [
      { typeKey: 'arrival_notice', label: 'Aviso de llegada', required: true },
      { typeKey: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true },
      { typeKey: 'packing_list', label: 'Lista de empaque (Packing List)', required: true },
      { typeKey: 'tos_appointment', label: 'Cita TOS', required: true },
      { typeKey: 'handling_instructions', label: 'Instrucciones de manejo especial', required: false },
      { typeKey: 'fumigation_cert', label: 'Certificado de fumigación', required: false },
    ],
    deliverables: [
      { label: 'Acta de recepción', description: 'Constancia de ingreso de mercancía al recinto' },
      { label: 'Boleta de ubicación / inventario', description: 'Posición asignada y stock registrado' },
      { label: 'Acta de despacho', description: 'Constancia de salida de la mercancía' },
      { label: 'Ticket de pesaje', description: 'Peso verificado en romana' },
    ],
  },

  // 4. Operaciones de Patio / TOS
  {
    key: 'yard_tos',
    name: 'Operaciones de Patio / TOS',
    group: 'Almacén / Patio',
    categorySlug: 'operaciones-portuarias',
    recommendedFor: ['yard', 'patio', 'container_yard', 'port_operator', 'portuario'],
    description: 'Gestión de citas, gate-in/gate-out y posicionamiento de contenedores en el patio del terminal.',
    estados: [
      { statusKey: 'appointment_scheduled', label: 'Cita programada', color: 'grey', isFinal: false },
      { statusKey: 'arrived', label: 'Arribado a terminal', color: 'yellow', isFinal: false },
      { statusKey: 'gate_in', label: 'Gate-in (ingreso)', color: 'blue', isFinal: false },
      { statusKey: 'in_yard', label: 'En patio', color: 'blue', isFinal: false },
      { statusKey: 'gate_out', label: 'Gate-out (salida)', color: 'green', isFinal: false },
      { statusKey: 'completed', label: 'Completado', color: 'green', isFinal: true },
      { statusKey: 'rejected', label: 'Rechazado en gate', color: 'red', isFinal: false },
    ],
    docInputs: [
      { typeKey: 'tos_appointment', label: 'Cita TOS', required: true },
      { typeKey: 'vehicle_data', label: 'Datos del vehículo', required: true },
      { typeKey: 'driver_data', label: 'Datos del chofer', required: true },
      { typeKey: 'container_ref', label: 'Datos del contenedor (número, tipo)', required: true },
      { typeKey: 'dangerous_goods_decl', label: 'Declaración de mercancía peligrosa (IMO)', required: false },
      { typeKey: 'reefer_setpoint', label: 'Set-point de refrigeración (reefer)', required: false },
    ],
    deliverables: [
      { label: 'Pase de gate', description: 'Autorización de ingreso/salida del terminal' },
      { label: 'EIR (Equipment Interchange Receipt)', description: 'Recibo de intercambio de equipo' },
      { label: 'Boleta de posición en patio', description: 'Ubicación asignada del contenedor' },
    ],
  },

  // 5. Operaciones Portuarias / Arribo
  {
    key: 'port_arrival',
    name: 'Operaciones Portuarias / Arribo',
    group: 'Portuario / Naviera',
    categorySlug: 'operaciones-portuarias',
    recommendedFor: ['port_operator', 'portuario', 'puerto'],
    description: 'Coordinación del arribo, atraque y descarga de buques en el terminal portuario.',
    estados: [
      { statusKey: 'programmed', label: 'Programado', color: 'grey', isFinal: false },
      { statusKey: 'berthed', label: 'Atracado', color: 'yellow', isFinal: false },
      { statusKey: 'discharging', label: 'En descarga', color: 'blue', isFinal: false },
      { statusKey: 'discharged', label: 'Descargado', color: 'blue', isFinal: false },
      { statusKey: 'departed', label: 'Zarpe', color: 'green', isFinal: true },
    ],
    docInputs: [
      { typeKey: 'arrival_notice', label: 'Aviso de llegada', required: true },
      { typeKey: 'manifest', label: 'Manifiesto de carga', required: true },
      { typeKey: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true },
      { typeKey: 'stowage_plan', label: 'Plano de estiba', required: false },
      { typeKey: 'dangerous_goods_decl', label: 'Declaración de mercancía peligrosa', required: false },
    ],
    deliverables: [
      { label: 'Reporte de descarga', description: 'Resumen de la operación de descarga' },
      { label: 'Tally / conteo', description: 'Conteo de bultos/contenedores' },
      { label: 'EIR', description: 'Recibo de intercambio de equipo' },
    ],
  },

  // 6. Naviera — Booking y B/L
  {
    key: 'shipping_booking',
    name: 'Naviera — Booking y B/L',
    group: 'Portuario / Naviera',
    categorySlug: 'operaciones-portuarias',
    recommendedFor: ['shipping_line', 'naviera'],
    description: 'Emisión de booking, confronta documental y generación del conocimiento de embarque (B/L).',
    estados: [
      { statusKey: 'received', label: 'Recibido', color: 'grey', isFinal: false },
      { statusKey: 'verified', label: 'Verificado', color: 'yellow', isFinal: false },
      { statusKey: 'confronted', label: 'Confrontado', color: 'blue', isFinal: false },
      { statusKey: 'validated', label: 'Validado', color: 'green', isFinal: true },
      { statusKey: 'rejected', label: 'Rechazado', color: 'red', isFinal: false },
    ],
    docInputs: [
      { typeKey: 'booking', label: 'Booking / Reserva', required: true },
      { typeKey: 'shipper_data', label: 'Datos del embarcador', required: true },
      { typeKey: 'cargo_details', label: 'Detalle de la carga', required: true },
      { typeKey: 'shipping_instructions', label: 'Instrucciones de embarque', required: false },
      { typeKey: 'vgm', label: 'Masa bruta verificada (VGM)', required: false },
    ],
    deliverables: [
      { label: 'Conocimiento de embarque (B/L)', description: 'Documento de transporte marítimo' },
      { label: 'Manifiesto de carga', description: 'Relación de carga del buque' },
      { label: 'Aviso de llegada', description: 'Notificación de arribo al consignatario' },
    ],
  },

  // 7. Consolidación LCL
  {
    key: 'lcl_consolidation',
    name: 'Consolidación LCL',
    group: 'Portuario / Naviera',
    categorySlug: 'operaciones-portuarias',
    recommendedFor: ['consolidator', 'consolidador'],
    description: 'Consolidación y desconsolidación de carga LCL con emisión de House B/L.',
    estados: [
      { statusKey: 'booking', label: 'Reservado', color: 'grey', isFinal: false },
      { statusKey: 'consolidation', label: 'En consolidación', color: 'yellow', isFinal: false },
      { statusKey: 'loaded', label: 'Cargado / Sellado', color: 'blue', isFinal: false },
      { statusKey: 'in_transit', label: 'En tránsito', color: 'blue', isFinal: false },
      { statusKey: 'deconsolidation', label: 'En desconsolidación', color: 'blue', isFinal: false },
      { statusKey: 'delivered', label: 'Entregado', color: 'green', isFinal: true },
    ],
    docInputs: [
      { typeKey: 'commercial_invoice', label: 'Factura comercial', required: true },
      { typeKey: 'packing_list', label: 'Lista de empaque (Packing List)', required: true },
      { typeKey: 'cargo_dimensions', label: 'Dimensiones y peso de la carga', required: true },
      { typeKey: 'cargo_insurance', label: 'Póliza de seguro de carga', required: false },
      { typeKey: 'dangerous_goods_decl', label: 'Declaración de mercancía peligrosa', required: false },
    ],
    deliverables: [
      { label: 'House B/L (HBL)', description: 'Conocimiento de embarque del consolidador' },
      { label: 'Manifiesto de consolidación', description: 'Detalle de la carga consolidada' },
      { label: 'Recibo de carga', description: 'Constancia de recepción de la carga' },
    ],
  },

  // 8. Pesaje / Romana
  {
    key: 'weighing',
    name: 'Pesaje / Romana',
    group: 'Auxiliares',
    categorySlug: 'servicios-auxiliares',
    recommendedFor: ['warehouse', 'wms', 'almacen'],
    description: 'Servicio de pesaje en romana certificada con emisión de ticket y certificado de peso.',
    estados: [
      { statusKey: 'scheduled', label: 'Programado', color: 'grey', isFinal: false },
      { statusKey: 'weighing', label: 'En pesaje', color: 'yellow', isFinal: false },
      { statusKey: 'registered', label: 'Registrado', color: 'blue', isFinal: false },
      { statusKey: 'certified', label: 'Certificado', color: 'green', isFinal: true },
    ],
    docInputs: [
      { typeKey: 'vehicle_data', label: 'Datos del vehículo', required: true },
      { typeKey: 'cargo_ref', label: 'Referencia de la carga', required: true },
      { typeKey: 'tare_declaration', label: 'Declaración de tara', required: false },
    ],
    deliverables: [
      { label: 'Ticket de pesaje', description: 'Peso bruto / tara / neto' },
      { label: 'Certificado de peso', description: 'Constancia oficial del pesaje' },
    ],
  },

  // 9. Inspección y Reconocimiento
  {
    key: 'inspection',
    name: 'Inspección y Reconocimiento',
    group: 'Auxiliares',
    categorySlug: 'servicios-auxiliares',
    recommendedFor: ['customs_agent', 'agente_aduanal', 'aduana', 'aduanal', 'compliance', 'risk'],
    description: 'Reconocimiento físico y documental de la mercancía, con registro de incidencias y evidencia fotográfica.',
    estados: [
      { statusKey: 'registered', label: 'Registrado', color: 'grey', isFinal: false },
      { statusKey: 'in_analysis', label: 'En análisis', color: 'yellow', isFinal: false },
      { statusKey: 'in_resolution', label: 'En resolución', color: 'blue', isFinal: false },
      { statusKey: 'resolved', label: 'Resuelto', color: 'green', isFinal: false },
      { statusKey: 'closed', label: 'Cerrado', color: 'green', isFinal: true },
    ],
    docInputs: [
      { typeKey: 'customs_declaration', label: 'Declaración aduanera (DUA)', required: true },
      { typeKey: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true },
      { typeKey: 'packing_list', label: 'Lista de empaque (Packing List)', required: true },
      { typeKey: 'technical_report', label: 'Informe técnico', required: false },
      { typeKey: 'product_samples', label: 'Muestras de producto', required: false },
    ],
    deliverables: [
      { label: 'Acta de reconocimiento', description: 'Resultado del reconocimiento físico/documental' },
      { label: 'Reporte de incidencias', description: 'Hallazgos y observaciones' },
      { label: 'Registro fotográfico', description: 'Evidencia gráfica del reconocimiento' },
    ],
  },

  // 10. Seguros y Garantías
  {
    key: 'insurance',
    name: 'Seguros y Garantías',
    group: 'Auxiliares',
    categorySlug: 'seguros-garantias',
    recommendedFor: ['financial', 'finanzas'],
    description: 'Emisión de pólizas de seguro de carga y garantías aduaneras con seguimiento de vigencia y siniestros.',
    estados: [
      { statusKey: 'quoted', label: 'Cotizado', color: 'grey', isFinal: false },
      { statusKey: 'issued', label: 'Emitido', color: 'yellow', isFinal: false },
      { statusKey: 'in_force', label: 'Vigente', color: 'green', isFinal: false },
      { statusKey: 'claimed', label: 'En siniestro', color: 'red', isFinal: false },
      { statusKey: 'settled', label: 'Liquidado', color: 'blue', isFinal: false },
      { statusKey: 'expired', label: 'Vencido', color: 'grey', isFinal: true },
    ],
    docInputs: [
      { typeKey: 'commercial_invoice', label: 'Factura comercial (valor de la carga)', required: true },
      { typeKey: 'cargo_details', label: 'Detalle de la carga y valor asegurado', required: true },
      { typeKey: 'bill_of_lading', label: 'Conocimiento de embarque (BL)', required: true },
      { typeKey: 'previous_claims', label: 'Historial de siniestros', required: false },
    ],
    deliverables: [
      { label: 'Póliza de seguro', description: 'Contrato de cobertura emitido' },
      { label: 'Certificado de cobertura', description: 'Constancia de aseguramiento de la carga' },
      { label: 'Fianza / garantía', description: 'Garantía aduanera cuando aplique' },
    ],
  },
];

export function getRecommendedTemplateKeys(roles: string[] = []): string[] {
  const lower = roles.map((r) => r.toLowerCase());
  return SERVICE_TEMPLATES
    .filter((t) => (t.recommendedFor ?? []).some((pat) => lower.some((r) => r.includes(pat))))
    .map((t) => t.key);
}
