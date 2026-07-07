# Design.md

## Diseño y Arquitectura — Marketplace Logístico AGD bajo Gobernanza SIDUNEA

**Proyecto:** Marketplace Logístico AGD
**Capas:** Marketplace AGD + TOS + WMS + Gobernanza SIDUNEA + Motor de Control y Trazabilidad
**Stack:** React.js + React Query + Zustand + Zod · NestJS + TypeORM · PostgreSQL 15+
**Versión:** 1.0
**Documentos relacionados:** `Plan.md`, `Rules.md`, `BD.md`

---

## 1. Objetivo del documento

Definir la arquitectura técnica y de experiencia del Marketplace Logístico AGD: arquitectura de capas, frontend, backend, modelo de eventos, seguridad, navegación, el diseño detallado de los dashboards (pantallas y subpantallas), el sistema visual y las integraciones desacopladas. Sirve como contrato de diseño para wireframes, prototipos, rutas React, módulos NestJS y handoff técnico.

---

## 2. Arquitectura general del ecosistema

```mermaid
flowchart LR
    PUB[Área pública] --> MKT[Marketplace Logístico AGD]
    IMP[Importador / Exportador] --> MKT
    AGT[Agente Aduanal] --> MKT
    PROV[Proveedores] --> MKT
    TRN[Transportista] --> MKT
    AGD[AGD / Almacén] --> MKT
    PORT[Operador Portuario] --> MKT

    MKT <--> TOS[TOS: citas, gates, patio]
    TOS <--> WMS[WMS: recepción, inventario, despacho]
    WMS <--> SID[SIDUNEA Mirror y documentos]
    SID <--> CTRL[Motor de Control y Trazabilidad]
    MKT <--> CTRL
    TOS <--> CTRL
    WMS <--> CTRL

    CTRL --> AUD[Auditor / Cumplimiento]
    CTRL --> REP[Reportes y Dashboards]
    CTRL --> NOT[Notificaciones]
    CTRL --> SEC[RBAC / ABAC / Seguridad]

    MKT --> PRICE[Pricing y Cotizaciones]
    PRICE --> ORD[Órdenes]
    ORD --> FIN[Pagos, Facturas, Comisiones, Settlements]
    FIN --> REP
```

El ecosistema separa cinco capas de gestión que se comunican mediante eventos de dominio y APIs internas. Ninguna capa lee ni escribe directamente en las tablas internas de otra: la comunicación cruzada ocurre a través de servicios y eventos, lo que permite que cada módulo evolucione sin romper el núcleo.

---

## 3. Arquitectura backend (NestJS)

### 3.1 Flujo de una petición

```text
Controller
→ DTO / Zod validation
→ Guard RBAC
→ Policy ABAC
→ Application Service
→ Domain Service
→ Repository (TypeORM)
→ PostgreSQL
→ Domain Event (event bus interno)
→ Audit Trail
→ Notification
```

Cada controlador recibe una petición, valida la entrada, comprueba el permiso de rol (RBAC) y la política por atributos (ABAC), delega en el servicio de aplicación, ejecuta la lógica de dominio, persiste mediante repositorio, emite el evento correspondiente, registra el audit trail y dispara notificaciones. La autorización es **backend-first**: el frontend solo complementa ocultando elementos.

### 3.2 Módulos NestJS

Los módulos siguen las cinco capas y los dominios funcionales: `auth`, `users`, `companies`, `providers`, `catalog/services`, `quotations`, `orders`, `cases/documents`, `tos`, `wms`, `sidunea-mirror`, `audit/control`, `pricing`, `finance`, `dashboards/reports`, `seo/search`, `notifications` y `admin/config`. Cada módulo expone controllers, DTOs, servicios de aplicación y dominio, repositorios y suscriptores de eventos.

### 3.3 Eventos de dominio (event bus interno)

```text
case.created
document.uploaded
document.approved
document.rejected
tos.appointment.confirmed
tos.gate_in.completed
wms.reception.completed
wms.inventory.created
sidunea.dua.registered
audit.finding.created
semaphore.changed
soft_lock.created
soft_lock.released
quotation.sent
quotation.approved
order.created
invoice.issued
payment.confirmed
psal.ready
tos.gate_out.completed
settlement.approved
case.closed
```

Cada acción relevante genera un evento que alimenta timeline, notificaciones, auditoría y reportes según permiso.

---

## 4. Arquitectura frontend (React)

### 4.1 Capas del cliente

```text
React UI
→ React Query (data fetching, cache, invalidación)
→ API Client
→ NestJS Controllers
```

- **React Query** gestiona la obtención de datos y el cache.
- **Zustand** mantiene el estado local y global (sesión, contexto de empresa, filtros).
- **Zod** valida formularios y respuestas.
- Las **rutas se organizan por rol**; cada ruta tiene un guard y cada componente se renderiza según permiso.

### 4.2 Estructura de navegación

La navegación principal se determina por el rol activo del usuario. Cada dashboard expone su propio conjunto de pantallas y subpantallas (ver sección 6). Existe además un área pública accesible sin sesión y un conjunto de pantallas transversales del marketplace compartidas por todos los perfiles autenticados.

### 4.3 Patrones de UI por permiso

Los componentes sensibles (costos, márgenes, comisiones, payloads internos de auditoría) se ocultan cuando el usuario carece del atributo de visibilidad financiera o de sensibilidad. El ocultamiento frontend nunca sustituye la validación backend: si un usuario manipula el cliente, el backend deniega la operación.

---

## 5. Diseño de capas de gestión

| Capa | Gestiona |
|---|---|
| **Marketplace AGD** | Directorio, perfiles públicos, catálogo, búsqueda y filtros, promociones, solicitudes, cotizaciones, órdenes, reputación, mensajería, pagos, facturación, comisiones, soporte |
| **TOS** | Slots, citas, agenda, puertas, control de acceso, QR, vehículos, conductores, gate-in, patio, posicionamiento, muelles, contenedores, gate-out, turnos |
| **WMS** | Preaviso, recepción, pesaje/romana, conteo, inspección, lotes, pallets, bultos, ubicaciones, inventario, reservas, bloqueos, movimientos, picking, despacho, evidencias |
| **Gobernanza SIDUNEA** | BL, manifiesto, DUA, DEC_HEAD, DEC_ITEM, ARR, ACT, P-SAL, canal y selectividad, levante, observaciones, adjuntos, versiones, estado de validación, discrepancias, SIDUNEA Mirror |
| **Control y Trazabilidad** | Workflow documental y operativo, audit trail, timeline, eventos, validaciones cruzadas, auditoría, hallazgos, semáforo, soft-lock, liberaciones, notificaciones, alertas, reportes, KPIs, seguridad |

---

## 6. Diseño detallado de dashboards (pantallas y subpantallas)

A continuación se describe cada dashboard con sus pantallas principales y subpantallas. Esta estructura es la base para wireframes y rutas React.

### 6.1 Dashboard Importador / Exportador

| Pantalla | Subpantallas |
|---|---|
| Inicio | Resumen de KPI · Alertas · Actividad reciente |
| Mis Operaciones | Importación · Exportación · Timeline · Tracking |
| Cotizaciones | Solicitar · Comparador · Aprobadas · Rechazadas |
| Órdenes | Activas · Históricas · Subórdenes por proveedor |
| Documentos | BL · Factura comercial · Packing list · DVA · DUA · Permisos |
| Pagos | Pendientes · Confirmados · Facturas · Recibos |
| Reportes | Costos · Tiempos · Trazabilidad |
| Soporte | Tickets · Chat · Preguntas frecuentes |

### 6.2 Dashboard Agente Aduanal

| Pantalla | Subpantallas |
|---|---|
| Clientes | Cartera · Operaciones · Estados |
| Expedientes | Checklist documental · Observaciones · Historial |
| DVA | Captura · Valoración · Revisión |
| DUA | Importación · Exportación · SAD |
| Manifiestos / BL | Master BL · House BL · Cruce documental |
| Validación Documental | Documentos obligatorios · Inconsistencias |
| Levante / P-SAL | Liquidación · Levante · Pase de salida |
| Alertas | Vencimientos · Observaciones · Trámites pendientes |

### 6.3 Dashboard AGD / Almacén

| Pantalla | Subpantallas |
|---|---|
| Recepción | Preaviso · Acta · Bultos · Peso · Precintos · Diferencias |
| WMS | Putaway · Relocalización · Cross-docking · Trazabilidad |
| Inventario | Por BL · Por contenedor · Por consignatario · Por régimen |
| Ubicaciones | Patio · Bloque · Rack · Nivel · Posición |
| Despacho | Picking · Staging · Carga · Gate-out |
| Servicios AGD | Almacenaje · Pesaje · Inspección · Consolidación · Desconsolidación |
| Facturación | Tarifas · Servicios facturables · Cuentas por cobrar |
| KPI | Ocupación · Permanencia · Despachos · Productividad |

### 6.4 Dashboard Transportista

| Pantalla | Subpantallas |
|---|---|
| Flota | Camiones · Chasis · Contenedores |
| Conductores | Licencias · Asignaciones · Estatus |
| Citas / Slots | Agenda · Confirmaciones · Reprogramaciones |
| Gate-In / Gate-Out | Acceso · Validación · Tiempos |
| Viajes | Asignados · En curso · Completados |
| Tracking | Ruta · ETA · Incidencias |
| POD | Prueba de entrega · Evidencias |
| Facturas | Cobranzas · Pagos · Historial |

### 6.5 Dashboard Operador Portuario / TOS

| Pantalla | Subpantallas |
|---|---|
| Buques y Viajes | ETA · ETB · ETD · Escalas |
| Muelle | Planificación · Atraque · Operaciones |
| Patio | Yard planning · Posicionamiento · Remanipulaciones |
| Equipos | Grúas · Reach stackers · Disponibilidad |
| Gate | Entradas · Salidas · Colas · OCR · RFID |
| Contenedores | Llenos · Vacíos · Reefers · Mercancías peligrosas |
| Turnos | Citas operativas · Ventanas horarias |
| Excepciones | Daños · Bloqueos · Incidentes |

### 6.6 Dashboard Naviera / Consolidador

| Pantalla | Subpantallas |
|---|---|
| Bookings | Reservas · Confirmaciones |
| Manifiestos | Carga · Descarga · Cierre |
| Master / House BL | Emisión · Consulta · Relacionamiento |
| Contenedores | Tracking · Disponibilidad · Estado |
| Desconsolidación | Separación por consignatario |
| ETA / ETD | Itinerario · Cambios · Alertas |
| Reportes | Volumen · Ocupación · Tiempos |

### 6.7 Dashboard Auditor / SENIAT

| Pantalla | Subpantallas |
|---|---|
| Consulta de Expedientes | Búsqueda avanzada · Vista integral |
| Cruce Documental | BL vs manifiesto · Manifiesto vs DUA · DUA vs DVA |
| Estados SIDUNEA | Manifiesto · DUA · Canal · Levante · P-SAL |
| Observaciones | Incidencias · Notas · Requerimientos |
| Auditoría | Bitácora · Trazabilidad · Evidencia |
| Reportes | Hallazgos · Estadísticas |
| Cumplimiento | Normativas · Alertas de riesgo |

### 6.8 Dashboard Superadmin / Backoffice

| Pantalla | Subpantallas |
|---|---|
| Usuarios y Roles | RBAC · Perfiles · Permisos |
| Proveedores | Alta · Validación · Reputación |
| Catálogos | Servicios · Categorías · Estados |
| Tarifas y Comisiones | Reglas · Descuentos · Liquidaciones |
| CMS Home | Banners · Promociones · Categorías |
| Documentos Maestros | Plantillas SIDUNEA · Formularios |
| Seguridad | Logs · MFA · Políticas |
| Integraciones | TOS · WMS · SIDUNEA Mirror · Pagos · Notificaciones |
| Reportes Globales | Ingresos · Operaciones · KPI |

### 6.9 Pantallas transversales del marketplace

| Pantalla | Subpantallas |
|---|---|
| Home Público | Buscador · Categorías · Destacados |
| Directorio de Proveedores | Filtros · Ranking · Perfil público |
| Catálogo de Servicios | Fichas · Tarifas · SLA |
| Vista Lista / Mapa | Geolocalización · Cobertura · Rutas |
| Promociones | Ofertas · Paquetes logísticos |
| Ayuda y Soporte | Preguntas frecuentes · Tickets · Chat |
| Centro Documental | Plantillas · Guías · Manuales |

### 6.10 Relación de dashboards con las capas

| Dashboard | Marketplace | TOS | WMS | SIDUNEA | Control |
|---|:---:|:---:|:---:|:---:|:---:|
| Importador / Exportador | Sí | Consulta | Consulta | Consulta ref. | Sí |
| Agente Aduanal | Sí | Consulta | Consulta | Sí | Sí |
| AGD / Almacén | Sí | Parcial | Sí | Consulta/valid. | Sí |
| Transportista | Sí | Sí | Parcial | Consulta autoriz. | Sí |
| Operador Portuario | Parcial | Sí | Parcial | Consulta | Sí |
| Naviera / Consolidador | Sí | Sí | Parcial | Manifiestos/BL | Sí |
| Auditor / SENIAT | Consulta | Consulta | Consulta | Sí | Sí |
| Superadmin / Backoffice | Sí | Config. | Config. | Config. ref. | Sí |
| Pantallas transversales | Sí | Consulta | Consulta | Centro doc. | Sí |

---

## 7. Flujo maestro de extremo a extremo

```mermaid
flowchart TD
    A[Registro y validación] --> B[Perfil empresarial]
    B --> C[Creación de expediente FUR-CASE]
    C --> D[Selección de servicios y proveedores]
    D --> E[Solicitud de cotización]
    E --> F[Carga documental]
    F --> G[Revisión documental]
    G --> H[Programación de cita TOS]
    H --> I[Asignación de transporte]
    I --> J[Gate-in]
    J --> K[Recepción WMS]
    K --> L[Pesaje / romana]
    L --> M[Inventario y ubicación]
    M --> N[SIDUNEA Mirror]
    N --> O[Auditoría cruzada]
    O --> P{Semáforo}
    P -->|Verde| Q[Liberación operativa]
    P -->|Amarillo| R[Subsanación]
    P -->|Rojo| S[Soft-lock]
    R --> O
    S --> T[Solicitud de liberación]
    T --> O
    Q --> U[Cotización definitiva]
    U --> V[Aprobación]
    V --> W[Orden]
    W --> X[Invoice]
    X --> Y[Pago]
    Y --> Z[P-SAL]
    Z --> AA[Picking y despacho]
    AA --> AB[Gate-out]
    AB --> AC[Comisión y settlement]
    AC --> AD[Cierre del expediente]
    AD --> AE[Reportes y archivo]
```

---

## 8. Diseño de seguridad

### 8.1 Autenticación

JWT con refresh token, expiración y revocación, recuperación de contraseña y soporte para 2FA en evolución futura.

### 8.2 Autorización

RBAC backend-first por permiso y ABAC backend-first por entidad/atributo. El frontend complementa ocultando elementos. La matriz RBAC y las reglas ABAC se detallan en `Rules.md`. Atributos clave de filtrado: `company_id`, `actor_id`, `operator_id`, `warehouse_id`, `terminal_id`, `provider_company_id`, `customer_company_id`, `logistics_case_id`, `assigned_user_id`, `role_scope`, `sensitivity_level`, `document_visibility`, `financial_visibility`, `internal_only`.

### 8.3 Datos sensibles y archivos

Se protegen credenciales, identificaciones, información financiera, costos, márgenes, comisiones, referencias bancarias, rutas de archivos y payloads internos. Los archivos se validan en formato y tamaño, se almacenan con hash, se descargan con acceso temporal autorizado y nunca exponen ruta física, bucket, credenciales ni URL permanente no autorizada.

```text
Document → Document Version → File Metadata → Storage Provider → Secure Download
```

---

## 9. Sistema visual (UI/UX)

### 9.1 Principios

- **Visibilidad 360°** con jerarquía clara de información por rol.
- **Cero hardcoding visual**: los colores del semáforo, los estados, los catálogos y los límites de archivo se parametrizan en tablas, no en el código de la interfaz.
- Consistencia entre dashboards: layout, navegación y patrones de tabla/detalle homogéneos.

### 9.2 Semáforo de control

El semáforo es el indicador visual central del estado de una operación. Sus colores se obtienen de parámetros configurables, no se codifican fijos:

| Estado | Significado |
|---|---|
| Verde | Documentos completos, sin discrepancias críticas, inventario conciliado, P-SAL válido, condiciones cumplidas |
| Amarillo | Advertencias, diferencias dentro de tolerancia, documentos por vencer, observaciones no bloqueantes |
| Rojo | Documento crítico faltante, discrepancia fuera de tolerancia, P-SAL inválido, soft-lock, riesgo o bloqueo |

### 9.3 Componentes recurrentes

Tablas con filtros y exportación, vista de detalle de expediente con timeline, comparador de cotizaciones, checklist documental, visor de evidencias, mapa/lista para directorio y cobertura, y paneles de KPI por rol.

---

## 10. Diseño de API (endpoints funcionales mínimos)

```text
# Identidad
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
GET  /api/v1/me
GET  /api/v1/users
GET  /api/v1/companies

# Marketplace
GET  /api/v1/public/providers
GET  /api/v1/public/services
GET  /api/v1/public/categories
POST /api/v1/quotation-requests
GET  /api/v1/quotations
POST /api/v1/quotations/:id/approve

# Expedientes y documentos
POST /api/v1/cases
GET  /api/v1/cases
GET  /api/v1/cases/:id
POST /api/v1/cases/:id/documents
POST /api/v1/documents/:id/review
GET  /api/v1/cases/:id/timeline

# TOS
POST /api/v1/tos/appointments
GET  /api/v1/tos/slots
POST /api/v1/tos/appointments/:id/confirm
POST /api/v1/tos/gate-events/gate-in
POST /api/v1/tos/gate-events/gate-out

# WMS
POST /api/v1/wms/receptions
POST /api/v1/wms/scale-tickets
POST /api/v1/wms/inventory-lots
POST /api/v1/wms/inventory-movements
POST /api/v1/wms/dispatches

# SIDUNEA Mirror
POST /api/v1/sidunea/mirror-cases
POST /api/v1/sidunea/manifests
POST /api/v1/sidunea/bls
POST /api/v1/sidunea/duas
POST /api/v1/sidunea/arr-act
POST /api/v1/sidunea/psal

# Auditoría
POST /api/v1/audits/run
GET  /api/v1/audits/:id/findings
GET  /api/v1/cases/:id/semaphore
POST /api/v1/soft-locks
POST /api/v1/soft-locks/:id/release-request
POST /api/v1/soft-locks/:id/approve-release

# Finanzas
POST /api/v1/orders/from-quotation/:id
POST /api/v1/invoices/from-order/:id
POST /api/v1/invoices/:id/issue
POST /api/v1/payment-intents
POST /api/v1/payments/manual
POST /api/v1/commission-calculations
POST /api/v1/settlements
```

---

## 11. Diseño de infraestructura

```mermaid
flowchart TB
    U[Usuarios Web / Móvil] --> RP[Reverse Proxy / Nginx]
    RP --> FE[Frontend React]
    RP --> API[Backend NestJS]
    API --> DB[(PostgreSQL)]
    API --> FS[File Storage]
    API --> EB[Event Bus interno]
    EB --> NT[Notifications]
    EB --> AT[Audit Trail]
    EB --> RP2[Reports / KPIs]
    API --> LOG[Logs]
    MON[Health / Readiness] --> API
    BCK[Backups] --> DB
    BCK --> FS
    CI[CI/CD] --> FE
    CI --> API
```

---

## 12. Integraciones futuras desacopladas

Las integraciones externas se añaden mediante el patrón de adaptadores, sin tocar el núcleo:

```text
Core Module → Integration Hub → Adapter → External Provider
```

Cada integración futura (pasarela de pago, email, SMS, WhatsApp, push, TOS/WMS/TMS/ERP externos, exportación contable, BI/data warehouse, OCR, IA documental, API pública, webhooks, geolocalización, firma electrónica) requiere feature flag, credenciales seguras, DTO interno y externo, mapper, retry, idempotencia, audit trail, logs, *dead letter* y rollback.

---

## 13. Resultado de diseño

La arquitectura entrega visibilidad 360°, cumplimiento documental referencial, automatización de workflows, trazabilidad completa, control en tiempo real e interoperabilidad entre capas. Cada dashboard ofrece a su rol exactamente las pantallas y datos que necesita, respetando RBAC/ABAC, y el motor de control garantiza que ninguna operación avance sin cumplir sus precondiciones.
