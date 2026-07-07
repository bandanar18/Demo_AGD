# Diagrama Entidad-Relación — Marketplace Logístico AGD

> Modelo de datos real extraído de la base `agd_sidunea`.
> **89 tablas** en total: **75** en el esquema `marketplace` + **14** en `odoo_ref`. **104** llaves foráneas físicas dentro de `marketplace`.
>
> En el diagrama se omite el prefijo `marketplace_` por legibilidad. El vínculo `PROVIDER → RES_PARTNER` es **lógico** (cruza esquemas; no es un FK físico).

---

## 1. Diagrama ER (Mermaid)

> Renderiza en GitHub, VS Code (extensión Mermaid) o en https://mermaid.live

```mermaid
erDiagram
  RES_PARTNER ||--o{ RES_USERS : "usuario"
  RES_PARTNER ||--o{ PROVIDER : "es proveedor"
  PROVIDER ||--o| PROVIDER_PROFILE : "perfil"
  PROVIDER ||--o| AGD_PROFILE : "almacén"
  PROVIDER ||--o| CARRIER_PROFILE : "transportista"
  PROVIDER ||--o| CUSTOMS_AGENT_PROFILE : "aduanal"
  PROVIDER ||--o| CONSOLIDATOR_PROFILE : "consolidador"
  PROVIDER ||--o| SHIPPING_LINE_PROFILE : "naviera"
  PROVIDER ||--o{ PROVIDER_VERIFICATION : "verificación"
  SERVICE_CATEGORY ||--o{ SERVICE_CATEGORY : "subcategoría"
  SERVICE_CATEGORY ||--o{ LOGISTICS_SERVICE : "clasifica"
  PROVIDER ||--o{ LOGISTICS_SERVICE : "publica"
  LOGISTICS_SERVICE ||--o{ SERVICE_RATE : "tarifa"
  LOGISTICS_SERVICE ||--o{ SERVICE_REQUIREMENT : "requisito"
  LOGISTICS_SERVICE ||--o{ SERVICE_DELIVERABLE : "entregable"
  LOGISTICS_SERVICE ||--o{ SERVICE_DOC_INPUT : "doc insumo"
  LOGISTICS_SERVICE ||--o{ SERVICE_DOC_STATUS : "estado proceso"
  LOGISTICS_CART ||--o{ LOGISTICS_CART_LINE : "línea"
  PROVIDER ||--o{ LOGISTICS_CART_LINE : "ofertado"
  LOGISTICS_SERVICE ||--o{ LOGISTICS_CART_LINE : "servicio"
  LOGISTICS_CART ||--o{ QUOTATION : "genera"
  PROVIDER ||--o{ QUOTATION : "recibe"
  QUOTATION ||--o{ QUOTATION_LINE : "línea"
  LOGISTICS_SERVICE ||--o{ QUOTATION_LINE : "servicio"
  QUOTATION ||--o{ QUOTATION_DOCUMENT : "documento"
  QUOTATION ||--o| CHAT_ROOM : "sala chat"
  CHAT_ROOM ||--o{ CHAT_MESSAGE : "mensaje"
  LOGISTICS_ORDER ||--o{ LOGISTICS_ORDER_LINE : "línea"
  QUOTATION_LINE ||--o| LOGISTICS_ORDER_LINE : "origina"
  LOGISTICS_SERVICE ||--o{ LOGISTICS_ORDER_LINE : "servicio"
  LOGISTICS_ORDER ||--o{ PROVIDER_SUBORDER : "subordena"
  PROVIDER ||--o{ PROVIDER_SUBORDER : "ejecuta"
  QUOTATION ||--o{ PROVIDER_SUBORDER : "referencia"
  LOGISTICS_ORDER ||--o{ IMPORT_OPERATION : "importación"
  LOGISTICS_ORDER ||--o{ EXPORT_OPERATION : "exportación"
  PROVIDER ||--o{ IMPORT_OPERATION : "agente aduanal"
  PROVIDER ||--o{ EXPORT_OPERATION : "agente aduanal"
  IMPORT_OPERATION ||--o| LOGISTICS_CASES : "expediente"
  EXPORT_OPERATION ||--o| LOGISTICS_CASES : "expediente"
  PROVIDER ||--o{ LOGISTICS_CASES : "agd/transp/naviera"
  LOGISTICS_CASES ||--o{ CASE_TIMELINE_EVENTS : "evento"
  LOGISTICS_CASES ||--o{ CASE_SEMAPHORES : "semáforo"
  LOGISTICS_CASES ||--o{ SOFT_LOCKS : "soft-lock"
  IMPORT_OPERATION ||--o{ OPERATION_TIMELINE : "hito"
  IMPORT_OPERATION ||--o{ CUSTOMS_DOCUMENT : "documento"
  EXPORT_OPERATION ||--o{ CUSTOMS_DOCUMENT : "documento"
  IMPORT_OPERATION ||--o{ DOCUMENT_CHECKLIST : "checklist"
  CUSTOMS_DOCUMENT ||--o{ DOCUMENT_CHECKLIST : "ítem"
  CUSTOMS_DOCUMENT ||--o{ DOCUMENT_VALIDATION : "validación"
  CUSTOMS_DOCUMENT ||--o{ DOCUMENT_OBSERVATION : "observación"
  IMPORT_OPERATION ||--o{ SIDUNEA_REFERENCE : "referencia"
  SIDUNEA_REFERENCE ||--o{ SIDUNEA_STATUS_LOG : "log estado"
  IMPORT_OPERATION ||--o{ RISK_EVALUATION : "evaluación"
  IMPORT_OPERATION ||--o{ DISCREPANCY_MATRIX : "matriz"
  DISCREPANCY_MATRIX ||--o{ DISCREPANCY_ITEM : "ítem"
  DISCREPANCY_ITEM ||--o{ DISCREPANCY_AUDIT : "auditoría"
  PROVIDER ||--o{ AGD_ZONE : "zona"
  AGD_ZONE ||--o{ AGD_LOCATION : "ubicación"
  AGD_LOCATION ||--o{ AGD_LOCATION : "padre"
  AGD_LOCATION ||--o{ AGD_INVENTORY : "stock"
  PROVIDER ||--o{ AGD_INVENTORY : "custodia"
  IMPORT_OPERATION ||--o{ AGD_INVENTORY : "mercancía"
  RECEPTION_ACT ||--o{ AGD_INVENTORY : "ingresa"
  AGD_INVENTORY ||--o{ AGD_INVENTORY_MOVEMENT : "movimiento"
  IMPORT_OPERATION ||--o{ RECEPTION_ACT : "acta"
  RECEPTION_ACT ||--o{ RECEPTION_ACT_LINE : "línea"
  PROVIDER ||--o{ TOS_SLOT : "slot"
  TOS_SLOT ||--o{ TOS_APPOINTMENT : "cita"
  PROVIDER ||--o{ VEHICLE : "vehículo"
  PROVIDER ||--o{ DRIVER : "chofer"
  VEHICLE ||--o{ TOS_APPOINTMENT : "unidad"
  DRIVER ||--o{ TOS_APPOINTMENT : "conductor"
  IMPORT_OPERATION ||--o{ TOS_APPOINTMENT : "operación"
  TOS_APPOINTMENT ||--o{ GATE_CONTROL : "gate"
  TOS_APPOINTMENT ||--o| RECEPTION_ACT : "recepción"
  LOGISTICS_CASES ||--o{ SCALE_TICKETS : "pesaje"
  VEHICLE ||--o{ SCALE_TICKETS : "pesa"
  VESSEL ||--o{ VOYAGE : "viaje"
  VOYAGE ||--o{ BILL_OF_LADING : "BL"
  IMPORT_OPERATION ||--o{ BILL_OF_LADING : "asociado"
  IMPORT_OPERATION ||--o{ INVOICE_REFERENCE : "factura"
  INVOICE_REFERENCE ||--o{ PAYMENT_REFERENCE : "pago"
  IMPORT_OPERATION ||--o{ PAYMENT_REFERENCE : "abono"
  SERVICE_CATEGORY ||--o{ COMMISSION_RULE : "regla"
  COMMISSION_RULE ||--o{ COMMISSION_LINE : "línea"
  LOGISTICS_ORDER_LINE ||--o{ COMMISSION_LINE : "base"
  PROVIDER ||--o{ SETTLEMENT : "liquidación"
  SETTLEMENT ||--o{ SETTLEMENT_LINE : "línea"
```

> Nota: casi todas las relaciones contra `IMPORT_OPERATION` existen en espejo hacia `EXPORT_OPERATION`. Se dibujan sobre importación para no duplicar líneas.

---

## 2. Glosario bilingüe de tablas (Inglés ↔ Español)

### 👤 Identidad y accesos (esquema `odoo_ref`)

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `res_partner` | Partner | Tercero | Empresa o persona (cliente, proveedor, contacto) |
| `res_users` | User | Usuario | Cuenta de acceso vinculada a un tercero |
| `res_groups` | Group / Role | Grupo / Rol | Roles del sistema (RBAC) |
| `res_groups_users_rel` | User-Group link | Relación usuario-grupo | Qué roles tiene cada usuario |
| `auth_refresh_token` | Refresh token | Token de refresco | Tokens JWT de sesión |
| `ir_attachment` | Attachment | Archivo adjunto | Archivos subidos al sistema |
| `ir_config_parameter` | Config parameter | Parámetro de configuración | Parámetros globales (sin hardcoding) |
| `ir_model_access` | Model access | Acceso a modelo | Permisos por modelo (RBAC) |
| `ir_rule` | Record rule | Regla de registro | Reglas de visibilidad de filas (ABAC) |
| `ir_rule_groups_rel` | Rule-group link | Relación regla-grupo | Qué reglas aplican a cada rol |
| `product_category` | Product category | Categoría de producto | Catálogo de productos (referencial) |
| `product_template` | Product template | Plantilla de producto | Productos base (referencial) |
| `uom_category` | UoM category | Categoría de unidad de medida | Agrupa unidades (masa, volumen, etc.) |
| `uom_uom` | Unit of measure | Unidad de medida | Kg, Ton, Contenedor 20', TEU, etc. |

### 🏢 Proveedores y perfiles

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_provider` | Provider | Proveedor | Empresa que ofrece servicios (eje del modelo) |
| `marketplace_provider_profile` | Provider profile | Perfil de proveedor | Descripción, cobertura, horarios, certificaciones |
| `marketplace_provider_verification` | Provider verification | Verificación de proveedor | Estado de validación/KYC del proveedor |
| `marketplace_agd_profile` | Warehouse (AGD) profile | Perfil de almacén AGD | Datos del almacén general de depósito |
| `marketplace_carrier_profile` | Carrier profile | Perfil de transportista | Datos de la empresa de transporte |
| `marketplace_customs_agent_profile` | Customs agent profile | Perfil de agente aduanal | Datos del agente de aduanas |
| `marketplace_consolidator_profile` | Consolidator profile | Perfil de consolidador | Datos del consolidador de carga |
| `marketplace_shipping_line_profile` | Shipping line profile | Perfil de naviera | Datos de la línea naviera |
| `marketplace_company_invitation` | Company invitation | Invitación a empresa | Invitaciones para unirse a una empresa |
| `marketplace_company_membership` | Company membership | Membresía de empresa | Usuarios que pertenecen a una empresa |

### 🛒 Catálogo / Marketplace

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_service_category` | Service category | Categoría de servicio | Árbol de categorías (admite subcategorías) |
| `marketplace_logistics_service` | Logistics service | Servicio logístico | Servicio publicado por un proveedor |
| `marketplace_service_rate` | Service rate | Tarifa de servicio | Precios por unidad/condición |
| `marketplace_service_requirement` | Service requirement | Requisito de servicio | Requisitos/documentos exigidos por el servicio |
| `marketplace_service_deliverable` | Service deliverable | Entregable de servicio | Documentos que entrega el proveedor |
| `marketplace_service_doc_input` | Service document input | Documento insumo del servicio | Documentos que aporta el cliente |
| `marketplace_service_doc_status` | Service process status | Estado de proceso del servicio | Etapas del flujo del servicio |

### 📝 Carrito · Cotización · Órdenes

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_logistics_cart` | Logistics cart | Carrito logístico | Carrito de servicios del cliente |
| `marketplace_logistics_cart_line` | Cart line | Línea de carrito | Cada servicio agregado al carrito |
| `marketplace_quotation` | Quotation | Cotización | Solicitud de cotización (RFQ) a un proveedor |
| `marketplace_quotation_line` | Quotation line | Línea de cotización | Cada servicio cotizado |
| `quotation_document` | Quotation document | Documento de cotización | Archivos subidos al expediente de la cotización |
| `quotation_process_state` | Quotation process state | Estado del proceso de cotización | Etapa actual del trámite |
| `marketplace_logistics_order` | Logistics order | Orden logística | Orden confirmada a partir de la cotización |
| `marketplace_logistics_order_line` | Order line | Línea de orden | Cada servicio de la orden |
| `marketplace_provider_suborder` | Provider suborder | Suborden por proveedor | Parte de la orden asignada a cada proveedor |

### 💬 Chat

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_chat_room` | Chat room | Sala de chat | Una sala por cotización/expediente |
| `marketplace_chat_message` | Chat message | Mensaje de chat | Mensajes de la conversación documental |

### 📦 Operaciones (Expediente)

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_import_operation` | Import operation | Operación de importación | Expediente de importación |
| `marketplace_export_operation` | Export operation | Operación de exportación | Expediente de exportación |
| `marketplace_logistics_cases` | Logistics case (master file) | Expediente logístico (maestro) | Caso maestro que une operación + actores |
| `marketplace_operation_timeline` | Operation timeline | Línea de tiempo de operación | Hitos de la operación |
| `marketplace_case_timeline_events` | Case timeline event | Evento del expediente | Eventos cronológicos del caso |
| `marketplace_case_semaphores` | Case semaphore | Semáforo del expediente | Estado verde/amarillo/rojo del caso |
| `marketplace_soft_locks` | Soft lock | Bloqueo blando (soft-lock) | Bloqueos no destructivos del flujo |

### 📄 Documentos / Aduana

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_customs_document` | Customs document | Documento aduanero | DUA, BL, factura, etc. del expediente |
| `marketplace_document_checklist` | Document checklist | Lista de verificación documental | Qué documentos faltan/están |
| `marketplace_document_validation` | Document validation | Validación de documento | Resultado de la revisión de un documento |
| `marketplace_document_observation` | Document observation | Observación de documento | Comentarios/rechazos sobre un documento |

### 🏛️ SIDUNEA (referencial)

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_sidunea_reference` | SIDUNEA reference | Referencia SIDUNEA | Referencia documental (siempre `is_official = FALSE`) |
| `marketplace_sidunea_status_log` | SIDUNEA status log | Bitácora de estado SIDUNEA | Historial de estados de la referencia |

### ⚠️ Riesgo y conciliación

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_risk_rule` | Risk rule | Regla de riesgo | Reglas que disparan alertas |
| `marketplace_risk_evaluation` | Risk evaluation | Evaluación de riesgo | Resultado del análisis de una operación |
| `marketplace_risk_alert` | Risk alert | Alerta de riesgo | Alertas abiertas (semáforo/soft-lock) |
| `marketplace_discrepancy_matrix` | Discrepancy matrix | Matriz de discrepancias | Comparación declarado vs real |
| `marketplace_discrepancy_item` | Discrepancy item | Ítem de discrepancia | Cada diferencia detectada |
| `marketplace_discrepancy_audit` | Discrepancy audit | Auditoría de discrepancia | Trazabilidad de la resolución |
| `marketplace_audit_log` | Audit log | Bitácora de auditoría | Audit trail global del sistema |

### 🏬 WMS — Almacén AGD

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_agd_zone` | Warehouse zone | Zona de almacén | Zonas (patio, bodega, refrigerado, etc.) |
| `marketplace_agd_location` | Warehouse location | Ubicación de almacén | Posiciones jerárquicas (bloque, rack, nivel) |
| `marketplace_agd_inventory` | Warehouse inventory | Inventario de almacén | Stock almacenado |
| `marketplace_agd_inventory_movement` | Inventory movement | Movimiento de inventario | Entradas, salidas y reubicaciones |
| `marketplace_reception_act` | Reception act | Acta de recepción | Recepción de mercancía en el almacén |
| `marketplace_reception_act_line` | Reception act line | Línea del acta de recepción | Detalle de bultos recibidos |

### 🚛 TOS — Patio y citas

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_tos_slot` | TOS slot (time slot) | Cupo TOS (franja horaria) | Cupos de atención del terminal |
| `marketplace_tos_appointment` | TOS appointment | Cita TOS | Cita de carga/descarga |
| `marketplace_gate_control` | Gate control | Control de acceso (gate) | Entrada/salida por el portón |
| `marketplace_vehicle` | Vehicle | Vehículo | Camiones/plataformas del transportista |
| `marketplace_driver` | Driver | Chofer / Conductor | Conductores del transportista |
| `marketplace_scale_tickets` | Scale ticket (weighbridge) | Ticket de pesaje (romana) | Pesajes bruto/tara/neto |

### 🚢 Naviera / Shipping

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_vessel` | Vessel | Buque | Embarcaciones |
| `marketplace_voyage` | Voyage | Viaje (itinerario) | Itinerarios del buque |
| `marketplace_bill_of_lading` | Bill of lading (BL) | Conocimiento de embarque (BL) | BL asociado al viaje/operación |

### 💰 Finanzas y facturación

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_invoice_reference` | Invoice reference | Referencia de factura | Facturas del expediente |
| `marketplace_payment_reference` | Payment reference | Referencia de pago | Pagos/abonos aplicados |
| `marketplace_commission_rule` | Commission rule | Regla de comisión | Cómo se calcula la comisión del marketplace |
| `marketplace_commission_line` | Commission line | Línea de comisión | Comisión calculada por línea de orden |
| `marketplace_settlement` | Settlement | Liquidación | Liquidación de pagos a proveedores |
| `marketplace_settlement_line` | Settlement line | Línea de liquidación | Detalle de cada liquidación |

### 🔎 Catálogo de apoyo / SEO / Configuración

| Tabla (DB) | English | Español | Qué almacena |
|---|---|---|---|
| `marketplace_hs_code` | HS code (tariff) | Código arancelario (HS) | Clasificación arancelaria |
| `marketplace_jsonld_schema` | JSON-LD schema | Esquema JSON-LD | Marcado estructurado para SEO |
| `marketplace_seo_landing` | SEO landing page | Página de aterrizaje SEO | Landings generadas para SEO |
| `marketplace_saved_search` | Saved search | Búsqueda guardada | Búsquedas guardadas por el usuario |
| `marketplace_search_log` | Search log | Bitácora de búsquedas | Registro de búsquedas (analítica) |
| `feature_flag` | Feature flag | Bandera de funcionalidad | Activación/desactivación de features |
