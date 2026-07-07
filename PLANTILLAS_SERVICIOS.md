# Plantillas de Servicios — Estados · Documentos · Entregables

> Base de configuración para publicar servicios en el Marketplace AGD, derivada de la
> **Matriz de Gobernanza del Ecosistema SIDUNEA** (Aduana Marítima de Puerto Cabello).
>
> Cada plantilla es un **punto de partida**: se pueden **agregar o quitar** estados, documentos
> requeridos/opcionales y entregables según el perfil del proveedor o el tipo de operación.

---

## Cómo se usa cada plantilla

Cada servicio se configura con **tres bloques**, que el sistema almacena en estas tablas:

| Bloque de la plantilla | Tabla en la BD | Campos que llena |
|---|---|---|
| **Estados de proceso** | `marketplace_service_doc_status` | `status_key`, `label`, `color`, `is_final`, `sort_order` |
| **Documentos requeridos / opcionales** | `marketplace_service_doc_input` | `type_key`, `label`, `required`, `sort_order` |
| **Documentos entregables** | `marketplace_service_deliverable` | `label`, `description`, `sort_order` |

**Reglas clave:**
- Un documento **requerido** tiene `required = true`; uno **opcional**, `required = false`.
- Los **documentos requeridos/opcionales** son insumos que aporta el **cliente** (parte `client`).
- Los **documentos entregables** los produce el **proveedor / agente aduanal** (parte `agent`); el cliente **no** los sube, solo los descarga.
- Un estado con `is_final = true` cierra el flujo (no admite transiciones posteriores).

---

## Vocabulario estándar de estados

### Colores (semáforo de estado)

| `color` | Significado | Uso típico |
|---|---|---|
| `grey` | Neutro / inicial | Borrador, programado, registrado |
| `yellow` | En revisión / pendiente | Verificación, validación, pendiente de acción |
| `blue` | En proceso | Trámite en curso, en ruta, en descarga |
| `green` | Aprobado / completado | Liquidado, despachado, entregado, cerrado |
| `red` | Rechazado / error | Rechazado, observado, no conforme, cancelado |

### Ciclo de vida del documento (genérico — aplica a todo documento maestro)

> Estados de **documento** (checkout): permiten editar, revisar y aprobar antes de publicar.

| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `draft` | Borrador | grey | false |
| 2 | `in_review` | En revisión | yellow | false |
| 3 | `approved` | Aprobado | blue | false |
| 4 | `published` | Publicado | green | false |
| 5 | `archived` | Archivado | grey | true |

### Estados de facturación (transversal — OPE-09)

| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `generated` | Generada | grey | false |
| 2 | `sent` | Enviada | yellow | false |
| 3 | `paid` | Pagada | green | true |
| 4 | `overdue` | Vencida | red | false |
| 5 | `voided` | Anulada | red | true |

---

# Plantillas por tipo de servicio

---

## 1. Gestión Aduanal / Despacho (DUA)
**Perfil:** Agente Aduanal · **Categoría:** Gestión Aduanal (`ADU`) · **Base:** OPE-05/06/08

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `draft` | Borrador | grey | false |
| 2 | `pre_validated` | Pre-validado | yellow | false |
| 3 | `submitted` | Enviado a SENIAT | blue | false |
| 4 | `in_process` | En trámite | blue | false |
| 5 | `channel_assigned` | Canal asignado (Verde/Amarillo/Rojo) | yellow | false |
| 6 | `settled` | Liquidado | blue | false |
| 7 | `released` | Levante autorizado | green | false |
| 8 | `closed` | Cerrado | green | true |
| — | `rejected` | Rechazado / Observado | red | true |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `bill_of_lading` | Conocimiento de embarque (BL) |
| `commercial_invoice` | Factura comercial |
| `packing_list` | Lista de empaque (Packing List) |
| `customs_power` | Poder notariado para aduana |

### Documentos opcionales (cliente)
| `type_key` | Etiqueta |
|---|---|
| `certificate_origin` | Certificado de origen |
| `phytosanitary` | Certificado fitosanitario |
| `import_license` | Licencia de importación (SIRE) |

### Documentos entregables (agente)
| Etiqueta | Descripción |
|---|---|
| Declaración aduanera (DUA) | Declaración Única de Aduanas presentada ante SENIAT |
| Planilla de liquidación de tributos | Determinación y liquidación de impuestos |
| Pase de salida / levante | Autorización de retiro de la mercancía |

---

## 2. Transporte Terrestre
**Perfil:** Transportista · **Categoría:** Transporte Terrestre (`TRN`) · **Base:** Gate-in/Gate-out

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `scheduled` | Programado | grey | false |
| 2 | `assigned` | Asignado (unidad + chofer) | yellow | false |
| 3 | `en_route` | En ruta | blue | false |
| 4 | `at_destination` | En destino | blue | false |
| 5 | `unloaded` | Descargado | blue | false |
| 6 | `completed` | Completado / Entregado | green | true |
| — | `cancelled` | Cancelado | red | true |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `transport_order` | Orden de transporte / carga |
| `vehicle_data` | Datos del vehículo (placa, tipo) |
| `driver_data` | Datos del chofer (cédula, licencia) |
| `cargo_ref` | BL / Guía de carga |

### Documentos opcionales (cliente)
| `type_key` | Etiqueta |
|---|---|
| `cargo_insurance` | Póliza de seguro de carga |
| `special_permit` | Permiso de carga especial / sobredimensionada |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Guía de despacho | Documento de salida de la mercancía |
| Comprobante de entrega (POD) | Acuse de recepción firmado en destino |
| Ticket de pesaje | Peso bruto / tara / neto de la unidad |

---

## 3. Almacenaje y Custodia (AGD / WMS)
**Perfil:** Almacén AGD · **Categoría:** Almacenaje AGD (`ALM`) · **Base:** OPE-03/04

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `scheduled` | Programado | grey | false |
| 2 | `received` | Recibido / Conforme | blue | false |
| 3 | `stored` | Almacenado | blue | false |
| 4 | `reserved` | Reservado para despacho | yellow | false |
| 5 | `dispatched` | Despachado | green | false |
| 6 | `closed` | Cerrado | green | true |
| — | `rejected` | Rechazado / No conforme | red | false |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `arrival_notice` | Aviso de llegada |
| `bill_of_lading` | Conocimiento de embarque (BL) |
| `packing_list` | Lista de empaque (Packing List) |
| `tos_appointment` | Cita TOS |

### Documentos opcionales (cliente)
| `type_key` | Etiqueta |
|---|---|
| `handling_instructions` | Instrucciones de manejo especial |
| `fumigation_cert` | Certificado de fumigación |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Acta de recepción | Constancia de ingreso de mercancía al recinto |
| Boleta de ubicación / inventario | Posición asignada y stock registrado |
| Acta de despacho | Constancia de salida de la mercancía |
| Ticket de pesaje | Peso verificado en romana |

---

## 4. Operaciones de Patio / TOS (Gate y Citas)
**Perfil:** Patio de Contenedores / Operador Portuario · **Base:** OPE-03 + Gate control

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `appointment_scheduled` | Cita programada | grey | false |
| 2 | `arrived` | Arribado a terminal | yellow | false |
| 3 | `gate_in` | Gate-in (ingreso) | blue | false |
| 4 | `in_yard` | En patio | blue | false |
| 5 | `gate_out` | Gate-out (salida) | green | false |
| 6 | `completed` | Completado | green | true |
| — | `rejected` | Rechazado en gate | red | false |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `tos_appointment` | Cita TOS |
| `vehicle_data` | Datos del vehículo |
| `driver_data` | Datos del chofer |
| `container_ref` | Datos del contenedor (número, tipo) |

### Documentos opcionales (cliente)
| `type_key` | Etiqueta |
|---|---|
| `dangerous_goods_decl` | Declaración de mercancía peligrosa (IMO) |
| `reefer_setpoint` | Set-point de refrigeración (reefer) |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Pase de gate | Autorización de ingreso/salida del terminal |
| EIR (Equipment Interchange Receipt) | Recibo de intercambio de equipo |
| Boleta de posición en patio | Ubicación asignada del contenedor |

---

## 5. Operaciones Portuarias / Arribo
**Perfil:** Operador Portuario · **Categoría:** Operaciones Portuarias (`POR`) · **Base:** OPE-01

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `programmed` | Programado | grey | false |
| 2 | `berthed` | Atracado | yellow | false |
| 3 | `discharging` | En descarga | blue | false |
| 4 | `discharged` | Descargado | blue | false |
| 5 | `departed` | Zarpe | green | true |

### Documentos requeridos (cliente / naviera)
| `type_key` | Etiqueta |
|---|---|
| `arrival_notice` | Aviso de llegada |
| `manifest` | Manifiesto de carga |
| `bill_of_lading` | Conocimiento de embarque (BL) |

### Documentos opcionales
| `type_key` | Etiqueta |
|---|---|
| `stowage_plan` | Plano de estiba |
| `dangerous_goods_decl` | Declaración de mercancía peligrosa |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Reporte de descarga | Resumen de la operación de descarga |
| Tally / conteo | Conteo de bultos/contenedores |
| EIR | Recibo de intercambio de equipo |

---

## 6. Naviera — Booking y B/L
**Perfil:** Naviera / Línea de transporte · **Base:** OPE-02

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `received` | Recibido | grey | false |
| 2 | `verified` | Verificado | yellow | false |
| 3 | `confronted` | Confrontado | blue | false |
| 4 | `validated` | Validado | green | true |
| — | `rejected` | Rechazado | red | false |

### Documentos requeridos (cliente / embarcador)
| `type_key` | Etiqueta |
|---|---|
| `booking` | Booking / Reserva |
| `shipper_data` | Datos del embarcador |
| `cargo_details` | Detalle de la carga |

### Documentos opcionales
| `type_key` | Etiqueta |
|---|---|
| `shipping_instructions` | Instrucciones de embarque |
| `vgm` | Masa bruta verificada (VGM) |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Conocimiento de embarque (B/L) | Documento de transporte marítimo |
| Manifiesto de carga | Relación de carga del buque |
| Aviso de llegada | Notificación de arribo al consignatario |

---

## 7. Consolidación LCL
**Perfil:** Consolidador · **Base:** Flujo LCL

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `booking` | Reservado | grey | false |
| 2 | `consolidation` | En consolidación | yellow | false |
| 3 | `loaded` | Cargado / Sellado | blue | false |
| 4 | `in_transit` | En tránsito | blue | false |
| 5 | `deconsolidation` | En desconsolidación | blue | false |
| 6 | `delivered` | Entregado | green | true |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `commercial_invoice` | Factura comercial |
| `packing_list` | Lista de empaque (Packing List) |
| `cargo_dimensions` | Dimensiones y peso de la carga |

### Documentos opcionales
| `type_key` | Etiqueta |
|---|---|
| `cargo_insurance` | Póliza de seguro de carga |
| `dangerous_goods_decl` | Declaración de mercancía peligrosa |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| House B/L (HBL) | Conocimiento de embarque del consolidador |
| Manifiesto de consolidación | Detalle de la carga consolidada |
| Recibo de carga | Constancia de recepción de la carga |

---

## 8. Pesaje / Romana
**Perfil:** Servicios Auxiliares · **Categoría:** Servicios Auxiliares (`AUX`)

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `scheduled` | Programado | grey | false |
| 2 | `weighing` | En pesaje | yellow | false |
| 3 | `registered` | Registrado | blue | false |
| 4 | `certified` | Certificado | green | true |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `vehicle_data` | Datos del vehículo |
| `cargo_ref` | Referencia de la carga |

### Documentos opcionales
| `type_key` | Etiqueta |
|---|---|
| `tare_declaration` | Declaración de tara |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Ticket de pesaje | Peso bruto / tara / neto |
| Certificado de peso | Constancia oficial del pesaje |

---

## 9. Inspección y Reconocimiento
**Perfil:** Servicios Auxiliares / Aduana · **Base:** OPE-07

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `registered` | Registrado | grey | false |
| 2 | `in_analysis` | En análisis | yellow | false |
| 3 | `in_resolution` | En resolución | blue | false |
| 4 | `resolved` | Resuelto | green | false |
| 5 | `closed` | Cerrado | green | true |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `customs_declaration` | Declaración aduanera (DUA) |
| `bill_of_lading` | Conocimiento de embarque (BL) |
| `packing_list` | Lista de empaque (Packing List) |

### Documentos opcionales
| `type_key` | Etiqueta |
|---|---|
| `technical_report` | Informe técnico |
| `product_samples` | Muestras de producto |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Acta de reconocimiento | Resultado del reconocimiento físico/documental |
| Reporte de incidencias | Hallazgos y observaciones |
| Registro fotográfico | Evidencia gráfica del reconocimiento |

---

## 10. Seguros y Garantías
**Perfil:** Servicios Auxiliares · **Categoría:** Seguros y Garantías (`SEG`)

### Estados de proceso
| Orden | `status_key` | Etiqueta | `color` | `is_final` |
|---|---|---|---|---|
| 1 | `quoted` | Cotizado | grey | false |
| 2 | `issued` | Emitido | yellow | false |
| 3 | `in_force` | Vigente | green | false |
| 4 | `claimed` | En siniestro | red | false |
| 5 | `settled` | Liquidado | blue | false |
| 6 | `expired` | Vencido | grey | true |

### Documentos requeridos (cliente)
| `type_key` | Etiqueta |
|---|---|
| `commercial_invoice` | Factura comercial (valor de la carga) |
| `cargo_details` | Detalle de la carga y valor asegurado |
| `bill_of_lading` | Conocimiento de embarque (BL) |

### Documentos opcionales
| `type_key` | Etiqueta |
|---|---|
| `previous_claims` | Historial de siniestros |

### Documentos entregables (proveedor)
| Etiqueta | Descripción |
|---|---|
| Póliza de seguro | Contrato de cobertura emitido |
| Certificado de cobertura | Constancia de aseguramiento de la carga |
| Fianza / garantía | Garantía aduanera cuando aplique |

---

# Plantilla en blanco (para copiar)

```markdown
## [Nombre del servicio]
**Perfil:** [tipo de proveedor] · **Categoría:** [código]

### Estados de proceso
| Orden | status_key | Etiqueta | color | is_final |
|---|---|---|---|---|
| 1 | draft        | Borrador   | grey  | false |
| 2 | in_process   | En proceso | blue  | false |
| 3 | completed    | Completado | green | true  |
| — | rejected     | Rechazado  | red   | true  |

### Documentos requeridos (cliente)  →  required = true
| type_key | Etiqueta |
|---|---|
|  |  |

### Documentos opcionales (cliente)  →  required = false
| type_key | Etiqueta |
|---|---|
|  |  |

### Documentos entregables (proveedor / agente)
| Etiqueta | Descripción |
|---|---|
|  |  |
```

---

# Apéndice — Matriz SIDUNEA de referencia

Las plantillas anteriores se apoyan en la taxonomía maestra de la infografía: **5 categorías de gobernanza · 28 documentos maestros**.

| Cat. | Nombre | Documentos maestros |
|---|---|---|
| **GOV** | Gobierno y Política | GOV-01 Política de Gobernanza · GOV-02 Manual de Roles · GOV-03 Matriz RACI · GOV-04 Política de Seguridad |
| **DAT** | Catálogos y Datos Maestros | DAT-01 Actores · DAT-02 Usuarios/Perfiles · DAT-03 Aduanas/Puertos · DAT-04 Regímenes/Trámites · DAT-05 Tributos/Tasas · DAT-06 Arancelario |
| **OPE** | Operación Documental Aduanera | OPE-01 Arribo · OPE-02 Manifiesto/B-L · OPE-03 Recepción/Gate-in · OPE-04 Inventario/Custodia · OPE-05 DUA/DAI/DVA · OPE-06 Selectividad/Control · OPE-07 Reconocimiento · OPE-08 Levante/Gate-out · OPE-09 Facturación/Pagos · OPE-10 Auditoría/Cierre |
| **TEC** | Integración y Soporte | TEC-01 SIDUNEA-AGD · TEC-02 TOS-WMS · TEC-03 Diccionario de Interfaces · TEC-04 Trazabilidad/Monitoreo |
| **CTR** | Control y Mejora Continua | CTR-01 KPI/SLA · CTR-02 Riesgos/Incidentes · CTR-03 Revisión Documental · CTR-04 Capacitación/Cambio |

**Definiciones clave:**
- **Estados de proceso:** fases o pasos que sigue un trámite (lo que configuras en cada plantilla).
- **Estados de documento:** ciclo de vida del documento desde su creación hasta su archivo (`draft → in_review → approved → published → archived`).
- **Checkout:** mecanismo que permite editar, revisar y aprobar antes de publicar.
