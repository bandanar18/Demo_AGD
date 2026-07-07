export interface DocSpec {
  type: string;
  label: string;
  required: boolean;
}

/**
 * Required and optional documents per operation type.
 * Keyed by the OperationType values defined in orders.api.ts.
 */
export const DOC_REQUIREMENTS: Record<string, DocSpec[]> = {
  import: [
    { type: 'bill_of_lading',     label: 'Conocimiento de embarque (BL)',   required: true  },
    { type: 'commercial_invoice', label: 'Factura comercial',                required: true  },
    { type: 'packing_list',       label: 'Lista de empaque (Packing List)',  required: true  },
    { type: 'certificate_origin', label: 'Certificado de origen',            required: false },
    { type: 'phytosanitary',      label: 'Certificado fitosanitario',        required: false },
    { type: 'import_license',     label: 'Licencia de importación (SIRE)',   required: false },
    { type: 'customs_power',      label: 'Poder notariado para aduana',      required: false },
  ],

  export: [
    { type: 'commercial_invoice', label: 'Factura comercial',                required: true  },
    { type: 'packing_list',       label: 'Lista de empaque (Packing List)',  required: true  },
    { type: 'certificate_origin', label: 'Certificado de origen',            required: true  },
    { type: 'export_license',     label: 'Permiso / licencia de exportación',required: false },
    { type: 'phytosanitary',      label: 'Certificado fitosanitario',        required: false },
    { type: 'customs_power',      label: 'Poder notariado para aduana',      required: false },
  ],

  transit: [
    { type: 'bill_of_lading',     label: 'Conocimiento de embarque (BL)',   required: true  },
    { type: 'transit_declaration',label: 'Declaración de tránsito',          required: true  },
    { type: 'commercial_invoice', label: 'Factura comercial',                required: false },
    { type: 'packing_list',       label: 'Lista de empaque (Packing List)',  required: false },
    { type: 'customs_power',      label: 'Poder notariado para aduana',      required: false },
  ],

  reexport: [
    { type: 'original_import_doc',label: 'Declaración de importación original', required: true  },
    { type: 'commercial_invoice', label: 'Factura comercial',                    required: true  },
    { type: 'packing_list',       label: 'Lista de empaque (Packing List)',      required: true  },
    { type: 'certificate_origin', label: 'Certificado de origen',                required: false },
    { type: 'customs_power',      label: 'Poder notariado para aduana',          required: false },
  ],

  bonded_storage: [
    { type: 'bill_of_lading',     label: 'Conocimiento de embarque (BL)',   required: true  },
    { type: 'commercial_invoice', label: 'Factura comercial',                required: true  },
    { type: 'packing_list',       label: 'Lista de empaque (Packing List)',  required: true  },
    { type: 'warehouse_auth',     label: 'Autorización de depósito aduanero',required: false },
    { type: 'customs_power',      label: 'Poder notariado para aduana',      required: false },
  ],
};
