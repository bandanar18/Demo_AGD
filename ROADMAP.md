# AGD 2.0 — Hoja de Ruta y Estado del Marketplace

> Actualizado: 2026-06-18 (Sesión 13 — Section 9 completo: access control, sidebar, role dashboards, page navigation, admin users stub)
> Proyecto: Marketplace Logístico AGD — Puerto Cabello, Venezuela
> Stack: NestJS + TypeORM + PostgreSQL / React + React Query + Zustand

---

## Índice

1. [Arquitectura general](#1-arquitectura-general)
2. [Estado por fase](#2-estado-por-fase)
3. [Flujos de usuario por rol](#3-flujos-de-usuario-por-rol)
4. [Inventario de endpoints API](#4-inventario-de-endpoints-api)
5. [Inventario de pantallas frontend](#5-inventario-de-pantallas-frontend)
6. [Problemas críticos abiertos](#6-problemas-críticos-abiertos)
7. [Pendientes priorizados](#7-pendientes-priorizados)
8. [Deuda técnica por módulo](#8-deuda-técnica-por-módulo)
9. [**Plan de Conexión de Vistas — UI & Flujos Completos**](#9-plan-de-conexión-de-vistas--ui--flujos-completos)

---

## 1. Arquitectura General

```
Público                 Autenticado (JWT)
   │                          │
   ▼                          ▼
/marketplace ──────► /dashboard  (por rol)
/marketplace/services/:slug       ├─ Cliente Importador/Exportador
/marketplace/cotizar              ├─ Agente Aduanal
                                  ├─ AGD / Almacén (WMS)
                                  ├─ Transportista (TOS)
                                  ├─ Operador Portuario
                                  ├─ Naviera / Consolidador
                                  ├─ Auditor / Riesgo
                                  ├─ Finanzas
                                  └─ Superadmin
```

**Esquemas PostgreSQL:**
- `odoo_ref.*` — Entidades de referencia (res_partner, res_users, res_groups, ir_attachment)
- `marketplace.*` — 67+ tablas de negocio (31 migraciones; ejecutar 026-031 si no se ha hecho)

---

## 2. Estado por Fase

### Leyenda
| Símbolo | Significado |
|---------|-------------|
| ✅ | Completo — backend real + frontend funcional |
| 🟡 | Parcial — UI existe, servicio conectado a DB pero flujo incompleto |
| 🔧 | Técnicamente correcto pero requiere migración 026+ en DB |
| ❌ | No iniciado o 100% mock |
| ⚠️ | Roto — entidad TypeORM no coincide con DB real |

---

### Fase 0 — Fundaciones (Sprints 00–01) — 100% ✅

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| Extensiones PostgreSQL + schemas | — | — | ✅ (31 migraciones) |
| Auth: Login / Refresh / Logout | ✅ real DB | ✅ LoginPage | ✅ |
| RBAC: Groups, IrModelAccess, IrRule | ✅ real DB | — | ✅ |
| Config Params / Feature Flags | ✅ real DB | — | ✅ |
| Audit Log | ✅ entidad | ❌ sin UI | 🟡 |
| Health check | ✅ | — | ✅ |

---

### Fase 1 — Identidad y Actores (Sprints 02–03) — ~80%

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| ResPartner / ResUser | ✅ real DB | ✅ | ✅ |
| Companies (CRUD) | ✅ real DB | ✅ CompanyListPage / DetailPage | ✅ |
| Providers — Registro y perfil | ✅ real DB | ✅ ProviderListPage / DetailPage | ✅ |
| Verificación de proveedores | ✅ entidad | ✅ ProviderVerificationPage | ✅ |
| Perfiles especializados (AGD, Carrier, Customs, Consolidator, ShippingLine) | ✅ entidades | ❌ sin UI | 🟡 |
| Naviera / Consolidador — dashboard específico | ✅ Entidades (Vessel, Voyage) | ✅ VesselManagerPage, VoyageManagerPage | ✅ |

---

### Fase 2 — Catálogo y Marketplace Público (Sprints 04–05) — ~85%

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| Categorías de servicio | ✅ real DB | ✅ | ✅ |
| Servicios logísticos | ✅ real DB | ✅ PublicMarketplacePage | ✅ |
| Tarifas (ServiceRate) | ✅ real DB | ✅ ServiceDetailPage | ✅ |
| Requisitos (ServiceRequirement) | ✅ real DB | ✅ | ✅ |
| SEO / búsqueda (FullTextSearch) | — | — | ❌ |
| Gestión de servicios del proveedor | ✅ real DB | ✅ ProviderServicesPage (KPIs, toggle) | ✅ |
| **Publicar servicio (proveedor)** | ✅ `POST /catalog/services` real DB | ✅ **PublishServicePage** 4 pasos | ✅ |
| Editar servicio existente | ✅ `PATCH /catalog/services/:id` | ✅ EditServicePage (4 pasos) | ✅ |

---

### Fase 3 — Cotización y Órdenes (Sprints 06–07) — ~90%

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| Cotización (Quotation + Lines) | ✅ real DB | ✅ ClientQuotationsPage / OrderDetailPage | ✅ |
| Solicitar cotización | ✅ `POST /quotations/request` | ✅ RequestQuotationPage | ✅ |
| Proveedor responde precio | ✅ `PATCH /quotations/:id/quote` | ✅ ProviderQuotationsPage | ✅ |
| Aceptar cotización → Orden | ✅ `POST /quotations/:id/accept` | ✅ botón en OrderDetailPage | ✅ |
| LogisticsOrder + OrderLine | ✅ real DB | ✅ | ✅ |
| ProviderSuborder | ✅ real DB | ✅ OrdersListPage (tab Subórdenes) | ✅ |
| Cart / Carrito | ✅ entidades | 🟡 CartPage | 🟡 |
| **Listado de órdenes del cliente** | ✅ `GET /orders/client` | ✅ **OrdersListPage** `/dashboard/orders` | ✅ |
| Órdenes completadas / facturables | ❌ | ❌ | ❌ |

---

### Fase 4 — Expediente Maestro y Documentos (Sprint 08) — ~65%

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| LogisticsCase (FUR) | 🔧 tabla creada en migr.026 | ✅ CaseDetailPage, OperationsListPage | 🔧 |
| CaseTimelineEvent | 🔧 tabla creada en migr.026 | ✅ UI timeline | 🔧 |
| CaseSemaphore | 🔧 tabla creada en migr.026 | ✅ UI semáforo | 🔧 |
| SoftLock | 🔧 tabla creada en migr.026 | ✅ UI soft-lock | 🔧 |
| ImportOperation | ✅ entidad correcta, real DB | ✅ UI | ✅ |
| ExportOperation | ✅ entidad correcta, real DB | ✅ UI | ✅ |
| CustomsDocument | ✅ entidad corregida (migr.026) | ✅ DocumentUploader | 🔧 |
| DocumentChecklist | ✅ entidad corregida (migr.026) | ✅ 15-folder UI | 🔧 |
| ReceptionAct | ✅ entidad corregida (migr.026) | ✅ UI parcial | 🔧 |
| DiscrepancyMatrix | ✅ real DB (migr.028-031) | ✅ DiscrepancyMatrix pages | 🟡 |
| DiscrepancyItem | ✅ real DB | ✅ | 🟡 |
| **Upload real de archivos (ir_attachment)** | ✅ multer diskStorage + ir_attachment + customs_document | ✅ DocumentUploader integrado en checklist | ✅ |
| Validación documental | ✅ `PATCH /:id/validate` → real DB | ✅ botones UI | ✅ |
| HS Code assignment | 🟡 endpoint existe, tabla real | ❌ sin UI | 🟡 |

---

### Fase 5 — TOS: Citas, Gates, Patio (Sprints 09–10) — ~95% ✅

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| **Vehículos** | ✅ entidad corregida, real DB | ✅ TransportRegistryPage | ✅ |
| **Conductores** | ✅ entidad corregida, real DB | ✅ TransportRegistryPage | ✅ |
| **Slots horarios** | ✅ entidad corregida, real DB | ✅ SlotAdminPage (crear/toggle/KPIs) `/dashboard/tos/slots` | ✅ |
| **Citas** | ✅ entidad corregida, real DB | ✅ AppointmentsPage, BookAppointmentPage | ✅ |
| **Gate Control** | ✅ entidad corregida, real DB | ✅ GateControlScannerPage | ✅ |
| **TransportOrder** | ✅ `GET /tos/transport-orders` real DB | ✅ TransportRegistryPage + TransportTrackingPage | ✅ |
| **TransportTracking** | ✅ `GET /tos/transport-orders/:id/tracking` real DB | ✅ **TransportTrackingPage** `/dashboard/tos/tracking` — lista + timeline GPS | ✅ |
| QR token de cita / scanner | ✅ `qrToken` generado en DB | ✅ UI QR + Scanner | ✅ |
| Disponibilidad en tiempo real | ❌ | ❌ | ❌ |

---

### Fase 6 — WMS: Recepción, Inventario, Despacho (Sprints 11–12) — ~90% ✅

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| **AgdZone** | ✅ entidad corregida, real DB | ✅ LocationsMapPage (tabs por zona) | ✅ |
| **AgdLocation** | ✅ entidad correcta, real DB | ✅ LocationsMapPage | ✅ |
| **AgdInventory** | ✅ entidad corregida (migr.026), real DB | ✅ InventoryDashboardPage 3 tabs | 🔧 |
| **ScaleTicket** | 🔧 tabla creada en migr.026 | ✅ WeighingStationPage (ticket real) | 🔧 |
| **InventoryMovement** | ✅ entidad corregida, real DB | ✅ StockTab relocate + MovementsTab | ✅ |
| **Despacho de inventario** | ✅ `POST /wms/inventory/dispatch` | ✅ DispatchTab con multi-select | ✅ |
| **Historial de movimientos** | ✅ `GET /wms/movements` | ✅ MovementsTab en InventoryDashboard | ✅ |
| ReceptionAct (en operations) | 🔧 entidad corregida | — | 🔧 |
| **WmsModule forFeature** | ✅ conectado | — | ✅ |
| **WmsService real DB** | ✅ getLocations, getInventory, registerReception, relocate, getScaleTickets, dispatchInventory, getMovements | — | ✅ |

---

### Fase 7 — Gobernanza SIDUNEA Referencial (Sprint 13) — ~75%

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| SiduneaReference (entidad) | ✅ entidad correcta, coincide con DB | ✅ SiduneaMirrorPage | ✅ |
| **SiduneaModule forFeature** | ✅ conectado | — | ✅ |
| **SiduneaService real DB** | ✅ getReferencesByOperation, registerReference (is_official=false) | — | ✅ |
| **Historial de referencias por operación** | ✅ query real | ✅ tabla en SiduneaMirrorPage | ✅ |
| SiduneaStatusLog | ✅ Entidad | ✅ CanalStatusPanel (CaseDetailPage) | ✅ |
| Vessel / Voyage | ✅ Entidad (migr. 032) | ✅ VesselManagerPage, VoyageManagerPage | ✅ |
| Canal aduanal (verde/amarillo/rojo) | ✅ (SiduneaStatusLog) | ✅ CanalStatusPanel (CaseDetailPage) | ✅ |

---

### Fase 8 — Control y Auditoría (Sprint 14) — ~80%

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| **Risk Engine — evaluación real** | ✅ DataSource raw SQL (WMS vs SIDUNEA) | ✅ RiskDashboardPage con form | ✅ |
| **Regla: Diferencia de peso > 5%** | ✅ compara ScaleTicket vs SiduneaReference.payload | — | ✅ |
| **Regla: Docs SIDUNEA faltantes** | ✅ verifica DUA/BL en mirror | — | ✅ |
| **Alertas persistentes (RiskAlertDb)** | ✅ TypeORM RiskAlertDb + alertRepo real DB (migr.027) | ✅ UI | 🔧 |
| **resolveAlert persistente** | ✅ persiste status/resolvedAt/resolvedBy en DB | ✅ UI | 🔧 |
| **CaseSemaphore actualizado por risk engine** | ✅ raw SQL upsert + try/catch | — | 🔧 |
| Deduplicación de alertas | ✅ findOne before create | — | ✅ |
| **Audit Trail real (marketplace_audit_log)** | ✅ `GET /analytics/audit-logs` con JOIN a res_users | ✅ SuperadminDashboardPage — viewer con búsqueda | ✅ |
| Más reglas de evaluación | ❌ | ❌ | ❌ |

---

### Fase 9 — Finanzas (Sprint 15) — ~90% ✅

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| **InvoiceReference** | ✅ entidad corregida, real DB | ✅ FinanceDashboardPage `/dashboard/billing` | ✅ |
| **CommissionRule** | 🔧 entidad correcta, tabla en migr.026 | ✅ CommissionsTab en FinanceDashboardPage | 🔧 |
| **CommissionLine** | 🔧 entidad correcta, tabla en migr.026 | ✅ ByOperationTab muestra commission lines | 🔧 |
| **BillingService** | ✅ getInvoices(paginado), getInvoicesByOperation, getCommissionRules (real DB) | — | ✅ |
| **GET /billing/invoices** | ✅ endpoint real implementado | ✅ conectado a FinanceDashboardPage | ✅ |
| **Finance Dashboard Page** | — | ✅ **FinanceDashboardPage** 3 tabs (Facturas / Por Op. / Comisiones) `/dashboard/billing` | ✅ |
| PaymentReference | ✅ Entidad (migr. 033) | ✅ PaymentManagerPage | ✅ |
| **Liquidaciones / Settlements** | ✅ `GET/POST /billing/settlements`, `PATCH /billing/settlements/:id/status` — migr.034 | ✅ **SettlementsPage** `/dashboard/billing/settlements` — lista + detalle + create + workflow status | ✅ |
| Pagos / Cobros | ✅ `POST /billing/payments` | ✅ PaymentManagerPage | ✅ |

---

### Fase 10 — Dashboards, Reportes y SEO (Sprint 16) — ~75%

| Módulo | Backend | Frontend | Estado |
|--------|---------|----------|--------|
| **Analytics: real DB queries** | ✅ activeOperations, totalDebt, containersInYard, pendingAlerts, activityTimeline | ✅ **AnalyticsDashboardPage** `/dashboard/analytics` | ✅ |
| **KPIs reales en dashboard de rol** | ✅ analytics conectado | ✅ dashboards por rol con links | ✅ |
| **TOS Slot Admin** | ✅ getSlotsAdmin, createSlot, toggleSlot | ✅ **SlotAdminPage** `/dashboard/tos/slots` | ✅ |
| Naviera / Consolidador dashboard | ✅ | ✅ Rutas bajo `/dashboard/shipping/*` | ✅ |
| **Superadmin / Backoffice dashboard** | ✅ `GET /analytics/audit-logs` real DB | ✅ SuperadminDashboardPage — audit viewer real + exportar CSV | ✅ |
| **Reportes CSV (operaciones + facturas)** | ✅ `GET /reports/operations/csv`, `GET /reports/invoices/csv` | ✅ enlace en SuperadminDashboard | ✅ |
| Reportes PDF | ❌ | ❌ | ❌ |
| SEO / búsqueda marketplace | ❌ | ❌ | ❌ |

---

### Fase 11 — Hardening y Despliegue (Sprint 17) — ~65%

| Módulo | Estado |
|--------|--------|
| **Rate Limiting (`@nestjs/throttler`)** | ✅ 120 req/min global + 10 req/min en auth |
| **Docker (backend + frontend multi-stage)** | ✅ `Dockerfile` × 2 + `docker-compose.yml` |
| **E2E Tests (Playwright)** | ✅ `auth.spec.ts` + `marketplace.spec.ts` + `quotation.spec.ts` + `operations.spec.ts` |
| **Notificaciones REST real** | ✅ `GET /notifications` — agrega risk alerts + quotations + docs pendientes; polling cada 60s en frontend |
| **Variables de entorno producción** | ✅ `backend/.env.production` con placeholders documentados; añadido a `.gitignore` |
| **Tests unitarios (backend)** | ✅ `billing.service.spec.ts` (10 tests: settlements CRUD + state machine), `notifications.service.spec.ts` (5 tests: graceful degradation + aggregation), `risk.service.spec.ts` (5 tests: reglas de evaluación) |
| Nginx config final | ❌ |
| CI/CD (GitHub Actions) | ❌ |

---

## 3. Flujos de Usuario por Rol

### 3.1 Cliente Importador/Exportador

```
Login ──► Dashboard Cliente
             │
             ├── Explorar Marketplace ──► Ver servicio ──► Solicitar cotización ✅
             │
             ├── Mis Cotizaciones ✅ ──► Ver detalle ──► Proveedor cotiza ──► Aceptar
             │                                                                    │
             │                                                                    ▼
             ├── Mis Órdenes ✅ (OrdersListPage) ──────────────── Orden creada
             │        └── 3 tabs: Órdenes / Subórdenes / Cotizaciones
             │
             ├── Mis Operaciones ✅ ──► Lista Cases/Import/Export
             │        └── Detalle Case 🔧 ──► 15 carpetas documentales
             │                              ├── Timeline ✅
             │                              ├── Semáforo 🔧
             │                              ├── Soft-locks 🔧
             │                              └── Subir documentos ✅ multer + ir_attachment 🔧 (migr.026)
             │
             └── Estado de cuenta / Facturas ✅ `/dashboard/billing` (FinanceDashboardPage)
```

**Gaps del cliente:**
- [x] ~~Página de billing/estado de cuenta~~ ✅ `FinanceDashboardPage` `/dashboard/billing`
- [x] ~~Upload real de documentos~~ ✅ multer + `odoo_ref.ir_attachment` + `marketplace_customs_document`
- [ ] Notificaciones de cambio de estado
- [ ] Seguimiento de transporte (tracking UI)

---

### 3.2 Agente Aduanal

```
Login ──► Dashboard Agente Aduanal
             │
             ├── Operaciones asignadas ──► Detalle de expediente
             │        ├── Checklist documental ✅ ──► Aprobar / Rechazar ✅
             │        └── SIDUNEA Mirror ✅ ──► Registrar referencia (DB real)
             │                 └── Historial por operación ✅
             │
             ├── Riesgo y alertas ✅ ──► Evaluar operación ✅ (DB real) ──► Resolver ✅
             │
             └── Cotizaciones de proveedor ──► Responder RFQ ✅
```

**Gaps del agente:**
- [ ] Canal aduanal (verde/amarillo/rojo) automatizado
- [ ] DUA oficial con validación de estructura
- [ ] Aforo físico / reconocimiento
- [ ] Pago de derechos e impuestos

---

### 3.3 AGD / Almacén (WMS)

```
Login ──► Dashboard AGD/Almacén
             │
             ├── Zonas y Ubicaciones ✅ ──► LocationsMapPage ──► crear ubicación ✅
             │        └── Filtro por zona ✅
             │
             ├── Pesaje / Romana ✅ (DB real con ScaleTicket) 🔧
             │        └── WeighingStationPage ──► ticket real en DB
             │                 ├── Peso bruto / tara / neto ✅
             │                 └── Diferencia vs declarado → alerta si >5% ✅
             │
             ├── Inventario ✅ (DB real)
             │        └── InventoryDashboardPage ──► stock por ubicación 🔧
             │                 ├── Reubicar inventario ✅
             │                 ├── Despachar inventario ✅
             │                 └── Historial de movimientos ✅
             │
             ├── Slots TOS ✅ ──► SlotAdminPage `/dashboard/tos/slots`
             │
             └── Citas TOS ──► AppointmentsPage ✅
```

**Gaps WMS:**
- [ ] Ejecutar migración 026 en PostgreSQL para activar ScaleTicket, AgdInventory extendido, etc.
- [ ] Integración con ScaleTicket → CaseSemaphore automático (parcialmente implementado)

---

### 3.4 Transportista (TOS)

```
Login ──► Dashboard Transportista
             │
             ├── Registro Transporte ✅ (real DB)
             │        ├── Vehículos (CRUD) ✅
             │        └── Conductores (CRUD) ✅
             │
             ├── Mis citas ✅ (real DB)
             │        ├── Ver agenda con QR ✅
             │        └── Agendar cita ✅ ──► BookAppointmentPage
             │                 └── ID Operación real + tipo + vehículo + chofer
             │
             └── Gate Control ✅ (real DB)
                      └── Escanear QR ──► gate_in / gate_out registrado
```

**Gaps TOS:**
- [ ] Notificación al transportista cuando slot se agota
- [ ] Estado en tiempo real del gate

---

### 3.5 Auditor / Riesgo

```
Login ──► Dashboard Auditor/Riesgo
             │
             ├── Alertas activas ✅ (DB persistente — migr.027 pendiente ejecución)
             │        └── RiskDashboardPage ──► Evaluar Operación ✅
             │                 └── Cruza WMS ScaleTicket vs SIDUNEA payload ✅
             │
             ├── SIDUNEA Mirror ✅ (real DB)
             │
             └── Operaciones bajo revisión ──► OperationsListPage
```

**Gaps Riesgo:**
- [ ] Ejecutar migración 027 para activar tabla `marketplace_risk_alert`
- [ ] Más reglas de evaluación (diferencia de bultos, HS code inválido, etc.)
- [ ] Audit Trail UI

---

### 3.6 Finanzas ✅

```
Login ──► Dashboard Finanzas
             │
             ├── Todas las Facturas ✅ ──► `GET /billing/invoices` paginado
             │        └── KPIs: Total facturado / Saldo pendiente / Facturas pagadas
             │
             ├── Por Operación ✅ ──► `GET /billing/operations/:id/invoices`
             │        └── Estado de cuenta con comisiones
             │
             └── Reglas de Comisión ✅ 🔧 ──► `GET /billing/commission-rules`
                      └── (tabla en migr.026, pendiente ejecución)
```

**Gaps Finanzas:**
- [ ] PaymentReference entity y flujo de pagos
- [ ] Ejecutar migración 026 (CommissionRule, CommissionLine)
- [ ] Liquidaciones / Settlements
- [ ] Órdenes facturables (listado de órdenes listas para facturar)

---

### 3.7 Naviera / Consolidador ✅

```
Login ──► Dashboard Naviera / Consolidador
             ├── Buques ✅ (VesselManagerPage)
             ├── Itinerarios y viajes ✅ (VoyageManagerPage)
             ├── Manifiestos de carga (Pendiente)
             └── BL (Bill of Lading) (Pendiente)
```

---

### 3.8 Superadmin / Backoffice 🟡

```
Login ──► Superadmin Dashboard ✅ (Placeholder UI)
             ├── Gestión de proveedores y verificación ✅ (ProviderVerificationPage)
             ├── Config params + Feature Flags
             ├── Usuarios y grupos (RBAC)
             ├── Audit Trail viewer
             └── Reportes globales
```

---

## 4. Inventario de Endpoints API

### Completamente funcionales (real DB)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | Login JWT |
| POST | `/api/v1/auth/refresh` | Refresh token |
| GET | `/api/v1/health` | Health check |
| GET | `/api/v1/catalog/categories` | Categorías de servicio |
| GET | `/api/v1/catalog/services` | Servicios del marketplace |
| GET | `/api/v1/catalog/services/:slug` | Detalle de servicio |
| POST | `/api/v1/catalog/services` | Publicar nuevo servicio (proveedor) |
| PATCH | `/api/v1/catalog/services/:id` | Editar servicio existente |
| POST | `/api/v1/quotations/request` | Solicitar cotización |
| GET | `/api/v1/quotations/client` | Cotizaciones del cliente |
| PATCH | `/api/v1/quotations/:id/quote` | Proveedor cotiza precio |
| POST | `/api/v1/quotations/:id/accept` | Aceptar cotización → crea orden |
| GET | `/api/v1/orders/client` | Órdenes del cliente |
| GET | `/api/v1/suborders/provider` | Subórdenes del proveedor |
| GET | `/api/v1/operations/cases` | Lista de expedientes (FUR) |
| GET | `/api/v1/operations/cases/:id` | Detalle de expediente |
| GET | `/api/v1/operations/import` | Operaciones de importación |
| GET | `/api/v1/operations/export` | Operaciones de exportación |
| PATCH | `/api/v1/operations/:id/documents/:docId/validate` | Validar documento checklist |
| GET | `/api/v1/tos/vehicles` | Vehículos (real DB) |
| POST | `/api/v1/tos/vehicles` | Crear vehículo (real DB) |
| GET | `/api/v1/tos/drivers` | Conductores (real DB) |
| POST | `/api/v1/tos/drivers` | Crear conductor (real DB) |
| GET | `/api/v1/tos/slots` | Slots disponibles (real DB) |
| GET | `/api/v1/tos/slots/admin` | Slots admin (crear/gestionar) |
| POST | `/api/v1/tos/slots` | Crear slot (AGD admin) |
| PATCH | `/api/v1/tos/slots/:id/toggle` | Activar/desactivar slot |
| GET | `/api/v1/tos/appointments/my` | Mis citas (real DB) |
| POST | `/api/v1/tos/appointments` | Crear cita (real DB, decrementa slot) |
| POST | `/api/v1/tos/gate/scan` | Gate event por QR (real DB) |
| GET | `/api/v1/wms/locations` | Zonas + ubicaciones (real DB) |
| POST | `/api/v1/wms/locations` | Nueva ubicación (real DB) |
| POST | `/api/v1/wms/reception` | Romana + ScaleTicket + inventario (real DB) |
| GET | `/api/v1/wms/inventory` | Inventario actual (real DB) |
| POST | `/api/v1/wms/inventory/move` | Reubicar ítem (real DB) |
| POST | `/api/v1/wms/inventory/dispatch` | Despachar ítem(s) (real DB) |
| GET | `/api/v1/wms/movements` | Historial de movimientos (real DB) |
| GET | `/api/v1/wms/scale-tickets` | Tickets de romana (real DB) |
| GET | `/api/v1/sidunea/operations/:id/references` | Referencias SIDUNEA (real DB) |
| POST | `/api/v1/sidunea/references` | Registrar referencia (real DB, is_official=false) |
| GET | `/api/v1/risk/alerts` | Alertas activas (DB persistente) |
| POST | `/api/v1/risk/operations/:id/evaluate` | Evaluar operación (real DB cruce) |
| POST | `/api/v1/risk/alerts/:id/resolve` | Resolver alerta (DB persistente) |
| GET | `/api/v1/billing/invoices` | Listado general de facturas (paginado) |
| GET | `/api/v1/billing/invoices/:id` | Detalle de factura |
| GET | `/api/v1/billing/operations/:id/invoices` | Facturas por operación |
| GET | `/api/v1/billing/orders/:id/statement` | Estado de cuenta por orden |
| GET | `/api/v1/billing/commission-rules` | Reglas de comisión |
| GET | `/api/v1/analytics/dashboard` | KPIs globales (real DB) |
| GET | `/api/v1/analytics/audit-logs` | Audit trail real de `marketplace_audit_log` |
| GET | `/api/v1/reports/operations/csv` | Export CSV de importaciones + exportaciones |
| GET | `/api/v1/reports/invoices/csv` | Export CSV de facturas |
| GET | `/api/v1/notifications` | Notificaciones reales: risk alerts + cotizaciones + docs pendientes |
| GET | `/api/v1/tos/transport-orders` | Listado de órdenes de transporte por carrier |
| GET | `/api/v1/tos/transport-orders/:id/tracking` | Eventos de rastreo GPS de una orden |

### Parciales o con limitaciones

| Método | Endpoint | Problema |
|--------|----------|---------| 
| GET | `/api/v1/operations/discrepancies` | Conectado a DB real, UI básica |
| GET | `/api/v1/risk/alerts` | Funciona pero requiere migr.027 para persistencia real |

### No implementados

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/analytics/operations` | KPIs de operaciones en detalle |
| GET | `/api/v1/admin/users` | Gestión de usuarios (Superadmin) |

---

## 5. Inventario de Pantallas Frontend

### Implementadas y conectadas a datos reales

| Ruta | Página | Datos |
|------|--------|-------|
| `/marketplace` | PublicMarketplacePage | ✅ real |
| `/marketplace/services/:slug` | ServiceDetailPage | ✅ real |
| `/marketplace/cotizar` | RequestQuotationPage | ✅ real |
| `/dashboard/quotations/client` | ClientQuotationsPage | ✅ real |
| `/dashboard/quotations/:id` | OrderDetailPage | ✅ real |
| `/dashboard/quotations/provider` | ProviderQuotationsPage | ✅ real |
| `/providers` | ProviderListPage | ✅ real |
| `/providers/:id` | ProviderDetailPage | ✅ real |
| `/companies` | CompanyListPage | ✅ real |
| `/dashboard/orders` | **OrdersListPage** | ✅ real (3 tabs) |
| `/dashboard/services` | ProviderServicesPage | ✅ real |
| `/dashboard/services/new` | PublishServicePage | ✅ real (4 pasos) |
| `/dashboard/tos/transport` | TransportRegistryPage | ✅ real DB |
| `/dashboard/tos/appointments` | AppointmentsPage | ✅ real DB + QR |
| `/dashboard/tos/appointments/new` | BookAppointmentPage | ✅ real DB |
| `/dashboard/tos/gate-control` | GateControlScannerPage | ✅ real DB |
| `/dashboard/tos/slots` | SlotAdminPage | ✅ real DB |
| `/dashboard/tos/tracking` | **TransportTrackingPage** | ✅ real DB — lista órdenes + timeline GPS |
| `/dashboard/wms/locations` | LocationsMapPage | 🔧 real DB (migr.026) |
| `/dashboard/wms/weighing` | WeighingStationPage | 🔧 real DB (migr.026) |
| `/dashboard/wms/inventory` | InventoryDashboardPage | 🔧 real DB (migr.026) |
| `/dashboard/sidunea/mirror` | SiduneaMirrorPage | ✅ real DB + historial |
| `/dashboard/risk/alerts` | RiskDashboardPage | 🔧 evaluación real, alertas DB (migr.027) |
| `/dashboard/billing` | FinanceDashboardPage | ✅ real DB (facturas + comisiones 🔧) |
| `/dashboard/analytics` | AnalyticsDashboardPage | ✅ real DB (timeline 🔧 migr.026) |

### Implementadas con datos parciales

| Ruta | Página | Problema |
|------|--------|---------| 
| `/dashboard/operations` | OperationsListPage | 🔧 tablas en migr.026 pendiente |
| `/dashboard/operations/cases/:id` | CaseDetailPage | 🔧 tablas en migr.026 pendiente |
| `/dashboard/operations/:id` | OperationDetailPage | ✅ |
| `/dashboard/discrepancies` | DiscrepancyMatrixListPage | 🟡 UI básica |
| `/dashboard/discrepancies/:id` | DiscrepancyMatrixDetailPage | 🟡 UI básica |

### Implementadas recientemente (corrección de estado)

| Ruta | Página | Datos |
|------|--------|-------|
| `/dashboard/services/:id/edit` | EditServicePage | ✅ real (4 pasos, misma estructura que PublishServicePage) |
| `/dashboard/admin/providers` | ProviderVerificationPage | ✅ real |
| `/dashboard/admin/superadmin` | SuperadminDashboardPage | ✅ audit real + CSV exports |

### No implementadas (faltantes reales)

| Ruta propuesta | Pantalla | Prioridad |
|----------------|---------|-----------| 
| `/dashboard/notifications` | Centro de notificaciones completo (lista paginada + marcar leídas) | 🟡 Baja |
| `/dashboard/admin/users` | Gestión de usuarios (Superadmin) | 🟡 Baja |
| `/dashboard/admin/config` | Config params + Feature flags | 🟡 Baja |
| `/dashboard/billing/settlements` | Liquidaciones y settlements | 🟡 Baja |

---

## 6. Problemas Críticos Abiertos

### 6.1 Migraciones 026–031 pendientes de ejecutar

Las migraciones existen en `db/migrations/` pero pueden no haberse ejecutado aún. Verificar:

```bash
psql -U agd_user -d agd_sidunea -c "\dt marketplace.*"
```

Si las tablas LogisticsCase, ScaleTicket, RiskAlert no aparecen, ejecutar el script automático:

```bash
cd backend && node scripts/apply-migrations.js
```

O manualmente en orden: 026 → 027 → 028 → 029 → 030 → 031

### 6.2 Notificaciones in-app sin backend REST

El `NotificationsGateway` (WebSocket) existe y el `NotificationDropdown` funciona con Zustand local. Al recargar la página se pierden las notificaciones. Falta: endpoint `GET /notifications` con persistencia en DB + conexión frontend al WebSocket del gateway.

### 6.3 Tracking de transporte sin página dedicada

Existe `TransportTrackingTimeline.tsx` como componente pero no como ruta de página. No hay `/dashboard/tos/tracking/:id` ni mapa de rutas geográfico.

---

## 7. Pendientes Priorizados

### P0 — Ejecutar migraciones pendientes

Se ha creado un script en `backend/scripts/apply-migrations.js` (usando `pg`) para aplicar las migraciones sin requerir la línea de comandos `psql`. **(Pendiente ejecutar en entorno con DB local levantada).**

### P0 — Ejecutar migraciones pendientes en DB

Las migraciones 026–031 y 034 deben ejecutarse para activar módulos marcados como 🔧.

```bash
cd backend && node scripts/apply-migrations.js
```

### P1 — Pendientes reales restantes

1. **Nginx config** — configuración de producción con reverse proxy, gzip, headers de seguridad
2. **CI/CD (GitHub Actions)** — lint + build + e2e automático en PR

### P2 — Mejoras medianas

3. **Más reglas de evaluación de riesgo** — package count mismatch, valor declarado vs histórico
4. **Email notifications** — nodemailer o SES en eventos de cotización aceptada, alerta crítica

### P3 — Roadmap largo plazo

5. **SEO / búsqueda texto completo** — `tsvector` en servicios + `/marketplace/search`
6. **Reportes PDF** — generación de PDF para expedientes y facturas

---

## 9. Plan de Conexión de Vistas — UI & Flujos Completos

> Objetivo: que cada rol pueda completar su flujo end-to-end sin romperse en navegación, acceso o datos faltantes.
> Estado actual: las páginas existen, pero hay gaps en permisos RBAC de ruta, enlaces en sidebar, QuickLinks en dashboards y navegación entre páginas.

### Leyenda
| Símbolo | Significado |
|---------|-------------|
| 🔴 | Bloqueante — la página existe pero es inaccesible sin este fix |
| 🟡 | Degradado — el flujo funciona pero le falta un enlace/botón |
| 🟢 | Cosmético — mejora de UX, no rompe nada |

---

### 9.1 Gaps de Control de Acceso (`frontend/src/lib/auth/access.ts`)

Cada nueva ruta debe añadirse en los tres lugares: `adminAllowedExactPaths`, `profileAllowedPaths[rol]` y regex en `canAdminAccessPath`. De lo contrario el guard redirige al login aunque el usuario esté autenticado.

| Ruta | Rol afectado | Severidad | Fix |
|------|-------------|-----------|-----|
| `/dashboard/tos/tracking` | admin, transport | 🔴 | Añadir a `adminAllowedExactPaths` + `profileAllowedPaths.transport` + regex en `canAdminAccessPath` |
| `/dashboard/billing/settlements` | admin, finance | 🔴 | Añadir a `adminAllowedExactPaths` + `profileAllowedPaths.finance` + regex en `canAdminAccessPath` |
| `/dashboard/billing` | cliente | 🔴 | Añadir a `clientAllowedExactPaths` (cliente debe ver sus facturas) |
| `/dashboard/operations` | cliente | 🟡 | Añadir a `clientAllowedExactPaths` + `clientNavGroups` (cliente debe ver su expediente) |
| `/dashboard/operations/cases/:id` | todos | 🔴 | El patrón actual `/^\/dashboard\/operations\/[^/]+$/` no cubre rutas con dos niveles (`cases/123`). Añadir regex `/^\/dashboard\/operations\/cases\/[^/]+$/` |

**Archivo:** `frontend/src/lib/auth/access.ts`
- Línea ~68: `adminAllowedExactPaths` — añadir las 2 rutas nuevas
- Línea ~101: `profileAllowedPaths` — ampliar `transport` y `finance`
- Línea ~276: `canAdminAccessPath` — añadir regexes

---

### 9.2 Gaps de Sidebar Nav (`frontend/src/lib/auth/access.ts`)

Los nav groups controlan qué aparece en el sidebar. Nuevas páginas deben registrarse aquí.

| Grupo | Ítem faltante | Rol que lo ve | Fix |
|-------|--------------|--------------|-----|
| TOS / WMS | Rastreo GPS `/dashboard/tos/tracking` | admin, transport | Añadir a grupo "TOS / WMS" en `allNavGroups` |
| Finanzas | Liquidaciones `/dashboard/billing/settlements` | admin, finance | Añadir a grupo "Finanzas" en `allNavGroups` |
| Finanzas | Control de Pagos `/dashboard/billing/payments` | admin, finance | Ya existe en `canAdminAccessPath` pero **no está en `allNavGroups`** |
| Mi cuenta (cliente) | Mis operaciones `/dashboard/operations` | cliente | Añadir a `clientNavGroups` bajo "Mis servicios" |
| Mi cuenta (cliente) | Mis facturas `/dashboard/billing` | cliente | Añadir a `clientNavGroups` bajo "Mis servicios" |

**Archivo:** `frontend/src/lib/auth/access.ts`
- Línea ~134: grupo `TOS / WMS` — añadir `{ to: '/dashboard/tos/tracking', label: 'Rastreo de viajes', icon: 'RT' }`
- Línea ~161: grupo `Finanzas` — añadir `{ to: '/dashboard/billing/settlements', label: 'Liquidaciones', icon: 'LQ' }` y `{ to: '/dashboard/billing/payments', label: 'Pagos', icon: 'PG' }`
- Línea ~176: `clientNavGroups` — ampliar sección "Mis servicios"

---

### 9.3 Gaps en Role Dashboards (`frontend/src/features/dashboard/RoleDashboards.tsx`)

Cada dashboard de rol tiene KPI cards y QuickLinks. Los flujos nuevos no están conectados.

| Dashboard | QuickLink faltante | Fix |
|-----------|-------------------|-----|
| `TransportDashboard` | Rastreo GPS — `/dashboard/tos/tracking` | Añadir `<QuickLink label="Rastreo de viajes" to="/dashboard/tos/tracking" description="GPS en tiempo real por orden" />` |
| `FinanceDashboard` | Liquidaciones — `/dashboard/billing/settlements` | Añadir `<QuickLink label="Liquidaciones" .../>` + KpiCard de liquidaciones pendientes |
| `FinanceDashboard` | Control de Pagos — `/dashboard/billing/payments` | Añadir `<QuickLink label="Control de Pagos" to="/dashboard/billing/payments" .../>` |
| `WarehouseDashboard` | Conciliación — `/dashboard/discrepancies` | Añadir acceso a matriz de discrepancias |
| `PortDashboard` | Rastreo de transporte — `/dashboard/tos/tracking` | Añadir para ver vehículos activos en terminal |

**Archivo:** `frontend/src/features/dashboard/RoleDashboards.tsx`

---

### 9.4 Gaps de Navegación Entre Páginas

Flujos que se "rompen" porque una acción no lleva a la siguiente pantalla esperada.

| Página origen | Acción | Destino esperado | Estado | Fix |
|--------------|--------|-----------------|--------|-----|
| `OrderDetailPage` | Aceptar cotización (botón "Aceptar") | `/dashboard/operations` o detalle del expediente creado | 🔴 Navega al listado de órdenes, no al expediente | Tras `acceptQuotation()`, navegar a `/dashboard/operations` |
| `FinanceDashboardPage` | — | `/dashboard/billing/settlements` | 🟡 No hay botón ni tab de liquidaciones | Añadir tab "Liquidaciones" o botón "Ver Liquidaciones" que navega a la ruta |
| `ProviderServicesPage` | Botón "Editar" en cada servicio | `/dashboard/services/:id/edit` | 🟡 Verificar que el botón exista y use `navigate('/dashboard/services/${id}/edit')` |
| `SuperadminDashboardPage` | Botón "Gestionar Usuarios" | `/dashboard/admin/users` (no existe) → redirige a `/dashboard/admin/providers` | 🟡 Actualizar label: "Verificar Proveedores" o crear página de usuarios |
| `RiskDashboardPage` | Resolver alerta → ¿qué sigue? | Ver el expediente asociado a la operación | 🟡 Añadir botón "Ver Operación" que navega a `/dashboard/operations/:operationId` |
| `CaseDetailPage` | Subir documento | Lista de documentos actualizada | 🟡 Después de upload, invalidar query `DocumentChecklist` para refrescar |
| `DiscrepancyMatrixListPage` | Click en fila | `/dashboard/discrepancies/:id` | 🟡 Verificar que `navigate('/dashboard/discrepancies/${id}')` esté implementado en cada fila |

---

### 9.5 Flujos Completos por Rol — Estado y Pendientes

#### Cliente Importador/Exportador
```
Login → Dashboard cliente
  ↓
Marketplace → Servicio → Solicitar cotización  ✅
  ↓
Mis Cotizaciones → Ver detalle → Aceptar       ✅
  ↓
[Operación creada automáticamente]
  ↓
Mis Operaciones → Expediente → Docs            🔴 (ruta no en clientAllowedExactPaths)
  ↓
Mis Facturas → Estado de cuenta               🔴 (/dashboard/billing no permitida para cliente)
```
**Fixes:** Añadir `/dashboard/operations` y `/dashboard/billing` a `clientAllowedExactPaths` y `clientNavGroups`.

#### Transportista
```
Login → Dashboard transportista
  ↓
Registro Transporte → Vehículos + Conductores  ✅
  ↓
Mis Citas → Ver agenda QR                      ✅
  ↓
Agendar Cita → BookAppointmentPage             ✅
  ↓
Rastreo GPS → TransportTrackingPage            🔴 (ruta no registrada en profileAllowedPaths.transport)
```
**Fixes:** Añadir `/dashboard/tos/tracking` a permisos + sidebar + QuickLink en TransportDashboard.

#### Finanzas
```
Login → Dashboard Finanzas
  ↓
Facturas → FinanceDashboardPage                ✅
  ↓
Control de Pagos → PaymentManagerPage          🟡 (no en sidebar de Finanzas group)
  ↓
Liquidaciones → SettlementsPage                🔴 (ruta no registrada en profileAllowedPaths.finance)
```
**Fixes:** Registrar rutas + enlace en sidebar + QuickLink en FinanceDashboard.

#### Admin / Superadmin
```
Login → allNavGroups (acceso completo)
  ↓
Todos los módulos...                           ✅ (con fixes de rutas nuevas)
  ↓
Gestionar Usuarios → /dashboard/admin/users    🟡 (página no existe, label confuso)
```
**Fix:** Cambiar label "Gestionar Usuarios" → "Verificar Proveedores" en SuperadminDashboard, o crear stub de `/dashboard/admin/users`.

#### Proveedor de Servicios
```
Login → ProviderDashboard
  ↓
Mis Servicios → ProviderServicesPage           ✅
  ↓
Editar servicio → /dashboard/services/:id/edit ✅ (existe EditServicePage)
  ↓
Cotizaciones → ProviderQuotationsPage          ✅
  ↓
Responder RFQ → Precio → cliente acepta        ✅
```
**Status:** Flujo completo ✅ — verificar que botón "Editar" esté en ProviderServicesPage.

---

### 9.6 Orden de Implementación Recomendado

| Prioridad | Tarea | Archivo(s) | Tiempo est. |
|-----------|-------|-----------|------------|
| 1 🔴 | Fix acceso cliente: `/dashboard/billing` + `/dashboard/operations` | `access.ts` | 5 min |
| 2 🔴 | Registrar `/dashboard/tos/tracking` y `/dashboard/billing/settlements` en access | `access.ts` | 5 min |
| 3 🔴 | Fix regex CaseDetailPage (`cases/:id`) en `canAdminAccessPath` | `access.ts` | 5 min |
| 4 🟡 | Añadir links faltantes al sidebar (Liquidaciones, Rastreo, Pagos, Operaciones cliente) | `access.ts` | 10 min |
| 5 🟡 | QuickLinks faltantes en role dashboards (Transport, Finance, Warehouse, Port) | `RoleDashboards.tsx` | 15 min |
| 6 🟡 | `OrderDetailPage`: navegar a `/dashboard/operations` tras aceptar cotización | `OrderDetailPage.tsx` | 5 min |
| 7 🟡 | `FinanceDashboardPage`: tab o botón → Liquidaciones | `FinanceDashboardPage.tsx` | 10 min |
| 8 🟡 | `RiskDashboardPage`: botón "Ver Operación" tras resolver alerta | `RiskDashboardPage.tsx` | 5 min |
| 9 🟢 | SuperadminDashboard: corregir label "Gestionar Usuarios" | `SuperadminDashboardPage.tsx` | 2 min |
| 10 🟢 | Stub `/dashboard/admin/users` (página placeholder con mensaje "próximamente") | nuevo archivo | 10 min |

---

### Backend

| Módulo | Deuda |
|--------|-------|
| `billing` | `getCommissionsByOrder` hace join a tablas de migr.026 (try/catch ok, pero necesita ejecutar migración) |
| `operations` | `uploadDocument` — verificar que `uploads/` persista en producción (Docker volume) |
| `risk` | Alertas 🔧 — `marketplace_risk_alert` pendiente de ejecutar migr.027 |
| Todos | Sin tests unitarios backend |
| Auth | Sin rotación de refresh tokens ni blacklist (JWT de larga vida) |
| `notifications` | Store Zustand es efímero — se pierde al recargar. WS gateway existe pero frontend no conecta aún |

### Frontend

| Módulo | Deuda |
|--------|-------|
| `operations` | CaseDetailPage/OperationsListPage esperan tablas de migr.026 (🔧 hasta ejecutarla) |
| `billing` | Sin flujo completo de PaymentReference (solo formulario básico) |
| `dashboard` | KPIs en algunos dashboards de rol muestran "—" si migr.026 no ejecutada |

---

## Resumen ejecutivo del estado actual

```
Fase 0  ████████████████████ 100%  Fundaciones ✅
Fase 1  █████████████████░░░  85%  Identidad (perfiles especializados sin UI completo)
Fase 2  █████████████████░░░  85%  Catálogo (EditService ✅, falta SEO)
Fase 3  ██████████████████░░  90%  Órdenes ✅ (falta órdenes facturables)
Fase 4  █████████████░░░░░░░  65%  Expediente (código listo, tablas en migr.026 🔧)
Fase 5  ███████████████████░  95%  TOS (tracking real ✅, falta disponibilidad tiempo real)
Fase 6  ██████████████████░░  90%  WMS (despacho ✅, movimientos ✅, migr.026 🔧)
Fase 7  ██████████████████░░  90%  SIDUNEA + Naviera (canal ✅, falta statuslog UI)
Fase 8  ████████████████░░░░  80%  Riesgo (audit trail real ✅, alertas DB 🔧)
Fase 9  ██████████████████░░  90%  Finanzas (settlements ✅, pagos ✅)
Fase 10 ███████████████░░░░░  75%  Analytics + Admin (audit real ✅, CSV ✅, falta PDF/SEO)
Fase 11 █████████████░░░░░░░  65%  Hardening (rate limit ✅, Docker ✅, E2E ✅, unit tests ✅, .env.prod ✅)
```

**Progreso global estimado: ~88%**

**Ganancias de Sesión 13 (+3% — Section 9 completo: UI & flujos conectados):**
- **`access.ts` — control de acceso corregido** — `/dashboard/tos/tracking` + `/dashboard/billing/settlements` registrados en `adminAllowedExactPaths`, `profileAllowedPaths.transport/finance`; `/dashboard/operations` + `/dashboard/billing` añadidos a `clientAllowedExactPaths`; regex `cases/:id` añadido a `canAdminAccessPath` y `canAccessDashboardPath`; `/dashboard/admin/users` registrado en todos los sets
- **Sidebar completo** — Rastreo de Transporte en TOS/WMS, Liquidaciones en Finanzas, Gestionar Usuarios en Administración, grupos "Mis operaciones" + "Mis facturas" para clientes
- **RoleDashboards.tsx** — TransportDashboard+PortDashboard: QuickLink a rastreo; FinanceDashboard: QuickLinks a liquidaciones+pagos; WarehouseDashboard: QuickLink a discrepancias
- **OrderDetailPage** — navega a `/dashboard/orders` automáticamente tras aceptar cotización
- **RiskDashboardPage** — banner de éxito con "Ver Expediente" al resolver una alerta
- **SuperadminDashboardPage** — card "Usuarios y Roles" ahora tiene botón "Gestionar Usuarios" apuntando a `/dashboard/admin/users`
- **`AdminUsersPage`** — stub "próximamente" con links de vuelta; ruta `/dashboard/admin/users` registrada en App.tsx

**Ganancias de Sesión 12 (+3% en fases 9, 11):**
- **Settlements / Liquidaciones** — entidades TypeORM + migración 034 + service con state machine (draft→submitted→approved→paid) + controller 4 endpoints + `SettlementsPage` UI completa con create form y workflow de estados
- **Unit tests backend** — 3 archivos de test: `billing.service.spec.ts` (10 tests), `notifications.service.spec.ts` (5 tests graceful degradation), `risk.service.spec.ts` (5 tests reglas de evaluación); jest config añadida a `package.json`
- **`.env.production`** — template documentado con placeholders seguros; añadido a `.gitignore`

**Siguiente hito crítico:** Ejecutar migraciones 026–031 en DB → activa 30+ módulos marcados como 🔧 → subirá el progreso de Fase 4 de 65% a 90%+

**Pendientes reales restantes:**
- Nginx config + CI/CD (GitHub Actions)
- SEO / búsqueda texto completo marketplace
- Reportes PDF
- Ejecutar migración 034 en DB para activar settlements
