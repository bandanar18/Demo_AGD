# PLAN.md

## Plan de Proyecto — Marketplace Logístico AGD bajo Gobernanza SIDUNEA

**Proyecto:** Marketplace Logístico para Almacén General de Depósito (AGD)
**Arquitectura funcional:** Marketplace AGD + TOS + WMS + Gobernanza SIDUNEA + Motor de Control y Trazabilidad
**Caso de aplicación:** Puerto Cabello, Venezuela
**Stack de referencia:** React.js + React Query + Zustand + Zod (frontend) · NestJS + TypeORM (backend) · PostgreSQL 15+ (base de datos)
**Versión:** 1.0
**Estado:** Plan maestro consolidado
**Documentos relacionados:** `Design.md`, `Rules.md`, `BD.md`

---

## 1. Resumen ejecutivo

El Marketplace Logístico AGD es una plataforma multi-proveedor que conecta importadores, exportadores, agentes aduanales, almacenes generales de depósito, transportistas, operadores portuarios, navieras y consolidadores en un único ecosistema digital, gobernado por reglas documentales de referencia SIDUNEA.

La plataforma integra cinco capas de gestión: el **Marketplace** comercial, un **TOS** (Terminal Operating System) para citas, puertas y patio, un **WMS** (Warehouse Management System) para recepción, inventario y despacho, una capa de **Gobernanza SIDUNEA** documental y referencial, y un **Motor de Control y Trazabilidad** que orquesta workflows, validaciones cruzadas, semáforo, soft-lock, auditoría y eventos de dominio.

El sistema es **propio y autónomo**. Odoo se usa únicamente como referencia conceptual de normalización (no hay instancia, sincronización ni dependencia del ERP). SIDUNEA se representa mediante un espejo documental referencial (no hay conexión directa ni emisión de actos aduaneros oficiales). La validación oficial corresponde siempre a los canales autorizados por SENIAT/SIDUNEA.

---

## 2. Objetivo y alcance

### 2.1 Objetivo

Construir y desplegar un marketplace logístico-aduanero que permita gestionar el ciclo de vida completo de una operación de importación o exportación, desde el registro del actor hasta el cierre del expediente, garantizando trazabilidad documental, conciliación física, control de accesos por rol y atributo, y liquidación financiera reproducible.

### 2.2 Dentro del alcance (MVP)

- Registro, validación y vinculación de usuarios y empresas.
- Directorio público de proveedores y catálogo de servicios logísticos.
- Cotizador, carrito logístico, órdenes y subórdenes por proveedor.
- Expedientes (FUR-CASE), checklist documental, versionado y validación.
- TOS: slots, citas, QR, gate-in/gate-out, vehículos y conductores.
- WMS: preaviso, recepción, romana/pesaje, inventario, ubicaciones y despacho.
- Gobernanza SIDUNEA referencial: BL, manifiesto, DUA, DEC_HEAD/ITEM, ARR/ACT, P-SAL.
- Motor de control: validaciones cruzadas, semáforo, soft-lock, auditoría y timeline.
- Pricing, facturación, pagos, comisiones y liquidaciones (settlements).
- Dashboards por rol, reportes, KPIs, SEO y búsqueda.
- Seguridad RBAC + ABAC backend-first, audit trail y trazabilidad.

### 2.3 Fuera del alcance (MVP) — desacoplado para futuro

Conexión directa con SIDUNEA, declaración oficial automática, validación jurídica automática, instancia/sincronización Odoo, pasarela de pago externa, email/SMS/WhatsApp/push, TOS/WMS/TMS/ERP externos, BI/data warehouse, OCR, IA documental, API pública y firma electrónica. Todas estas conexiones deben poder añadirse mediante *adapters* sin romper el núcleo.

---

## 3. Arquitectura de referencia (cinco capas de gestión)

| Capa | Función | Componentes principales |
|---|---|---|
| **Marketplace AGD** | Plataforma comercial y de servicios | Directorio, catálogo, cotizaciones, órdenes, reputación, mensajería, pagos |
| **TOS** | Operación portuaria, muelle y patio | Slots, citas, QR, gates, patio, muelle, contenedores, turnos |
| **WMS** | Gestión de almacenes e inventarios | Preaviso, recepción, romana, inventario, ubicaciones, picking, despacho |
| **Gobernanza SIDUNEA** | Cumplimiento, validación y control documental | BL, manifiesto, DUA, DEC, ARR/ACT, P-SAL, SIDUNEA Mirror |
| **Motor de Control y Trazabilidad** | Workflows, reglas, eventos y analítica | Validaciones cruzadas, semáforo, soft-lock, audit trail, timeline, KPIs |

La regla final de arquitectura es que **toda acción conecte**: `USUARIO + ROL + EMPRESA + EXPEDIENTE + MÓDULO + DATO + WORKFLOW + EVENTO + AUDIT TRAIL + PERMISO`.

---

## 4. Stack tecnológico

### 4.1 Frontend

- **React.js** como framework de UI.
- **React Query** para data fetching, cache e invalidación.
- **Zustand** para estado local y global.
- **Zod** para validación de esquemas y formularios.
- Guards de rutas, componentes condicionados por permiso y rutas por rol.

### 4.2 Backend

- **NestJS** como framework de aplicación.
- **TypeORM** como ORM.
- Arquitectura por capas: `Controller → DTO/Zod → Guard RBAC → Policy ABAC → Application Service → Domain Service → Repository → DB → Domain Event → Audit Trail → Notification`.
- Event bus interno para eventos de dominio.

### 4.3 Base de datos

- **PostgreSQL 15 o superior** (motor canónico del modelo de datos descrito en `BD.md`).
- Dos esquemas: `odoo_ref` (referencias normalizadas tipo Odoo) y `marketplace` (lógica propia).
- Uso de `JSONB`, `TIMESTAMPTZ`, `GENERATED ALWAYS AS IDENTITY`, `gen_random_uuid()` y Row Level Security para multiempresa.

> **Nota de consistencia técnica.** El documento de flujo integral menciona MySQL como referencia inicial, mientras que el modelo de datos detallado está escrito para PostgreSQL y usa características específicas (JSONB, RLS, `pgcrypto`, `unaccent`). Se recomienda **PostgreSQL** como motor de producción por compatibilidad directa con el DDL existente. TypeORM permite portar a MySQL si el proyecto lo decide, asumiendo la sustitución de los tipos y reglas específicas de PostgreSQL.

### 4.4 Infraestructura

Reverse proxy (Nginx) → Frontend React / Backend NestJS → PostgreSQL + File Storage + Event Bus interno → Notifications, Audit Trail, Reports/KPIs. Health/readiness checks, logs, backups de DB y storage, y CI/CD para builds de frontend y backend.

---

## 5. Módulos, dashboards y servicios

### 5.1 Dashboards por perfil (70 pantallas principales)

| # | Dashboard | Pantallas principales |
|---|---|---:|
| 1 | Importador / Exportador | 8 |
| 2 | Agente Aduanal | 8 |
| 3 | AGD / Almacén | 8 |
| 4 | Transportista | 8 |
| 5 | Operador Portuario / TOS | 8 |
| 6 | Naviera / Consolidador | 7 |
| 7 | Auditor / SENIAT | 7 |
| 8 | Superadmin / Backoffice | 9 |
| 9 | Pantallas transversales | 7 |
| | **Total** | **70** |

El detalle de pantallas y subpantallas se desarrolla en `Design.md`.

### 5.2 Catálogo de servicios logísticos (publicables por proveedor)

Los servicios se modelan en `marketplace_logistics_service` y se agrupan por categoría. El catálogo base incluye: **almacenaje**, **pesaje/romana**, **inspección**, **consolidación**, **desconsolidación**, **transporte/retiro/entrega**, **gestión documental aduanal**, **manipulación de carga**, **servicios portuarios**, y servicios auxiliares (embalaje, reembalaje, fumigación, certificación, seguridad, mantenimiento). Cada servicio define SLA, requisitos documentales y si requiere referencia SIDUNEA.

---

## 6. Roles del sistema (visión general)

El sistema define aproximadamente diez grupos de actores con múltiples roles cada uno: usuarios públicos, clientes del marketplace, agencias aduanales, AGD/almacén, operación portuaria/TOS, transporte, otros proveedores (naviera, consolidador, inspección, auxiliares), auditoría y cumplimiento, comercial y finanzas, y administración de plataforma. La matriz RBAC completa, las reglas ABAC y la descripción de cada rol se especifican en `Rules.md`.

---

## 7. Modelo de fases y roadmap

El proyecto se organiza en **12 fases** alineadas con los sprints de referencia (`SPRINT_00` a `SPRINT_17`) y con el orden de implementación del modelo de datos.

| Fase | Sprints | Nombre | Resultado |
|---|---|---|---|
| 0 | 00–01 | Fundaciones | Infra, esquemas, autenticación, RBAC/ABAC, catálogos base |
| 1 | 02–03 | Identidad y actores | Usuarios, empresas, proveedores, verificación, perfiles |
| 2 | 04–05 | Catálogo y marketplace público | Servicios, categorías, búsqueda, directorio, SEO base |
| 3 | 06–07 | Cotización y órdenes | RFQ, cotizaciones, carrito, órdenes, subórdenes |
| 4 | 08 | Expedientes y documentos | Cases (FUR), checklist, versionado, validación documental |
| 5 | 09–10 | TOS | Slots, citas, QR, gate-in/out, vehículos, conductores |
| 6 | 11–12 | WMS | Recepción, romana, inventario, ubicaciones, picking, despacho |
| 7 | 13 | Gobernanza SIDUNEA | BL, manifiesto, DUA, DEC, ARR/ACT, P-SAL, referencias |
| 8 | 14 | Control y auditoría | Validaciones cruzadas, semáforo, soft-lock, timeline |
| 9 | 15 | Finanzas | Facturas, pagos, comisiones, settlements |
| 10 | 16 | Dashboards, reportes y SEO | Dashboards por rol, KPIs, reportes, búsqueda guardada |
| 11 | 17 | Hardening y despliegue | QA, pruebas E2E, seguridad, performance, release |

---

## 8. Detalle de fases

### Fase 0 — Fundaciones (Sprints 00–01)

**Entregables:** repositorios y CI/CD, esquemas `odoo_ref` y `marketplace`, extensiones PostgreSQL, autenticación JWT con refresh token, guard RBAC y policy ABAC base, tablas de catálogos/parámetros/feature flags, audit trail y event bus.
**Hito:** un usuario puede registrarse, autenticarse y el sistema aplica permisos por rol sin hardcoding.

### Fase 1 — Identidad y actores (Sprints 02–03)

**Entregables:** `res_partner`, `res_users`, `res_groups`, empresas, vinculación usuario-empresa, alta de proveedores (`marketplace_provider`), verificación y perfiles especializados (AGD, carrier, agente aduanal, consolidador, naviera).
**Hito:** un proveedor puede ser registrado, validado y publicar su perfil; un cliente puede ser vinculado a su empresa con rol y scope.

### Fase 2 — Catálogo y marketplace público (Sprints 04–05)

**Entregables:** categorías y servicios logísticos, tarifas, requisitos de servicio, directorio público, búsqueda y filtros, landings SEO y JSON-LD, búsquedas guardadas.
**Hito:** el área pública muestra proveedores y servicios buscables y filtrables.

### Fase 3 — Cotización y órdenes (Sprints 06–07)

**Entregables:** solicitud de cotización (RFQ), cotizaciones y líneas, carrito logístico, órdenes, líneas de orden y subórdenes por proveedor, máquina de estados de cotización y orden.
**Hito:** un cliente solicita cotización, la aprueba y se genera una orden con subórdenes por proveedor.

### Fase 4 — Expedientes y documentos (Sprint 08)

**Entregables:** expedientes (FUR-CASE), participantes, checklist documental generado por tipo de operación, carga de archivos con hash y versionado, revisión documental, timeline y eventos.
**Hito:** se crea un expediente, se cargan documentos y un revisor los aprueba/rechaza con trazabilidad.

### Fase 5 — TOS (Sprints 09–10)

**Entregables:** terminales/patios/puertas/muelles, calendarios y slots, citas con validación de documentos y transporte, emisión de QR, gate-in y gate-out, registro de vehículos y conductores, control de patio y turnos.
**Hito:** se programa una cita, se emite QR y se ejecuta gate-in que habilita la recepción WMS.

### Fase 6 — WMS (Sprints 11–12)

**Entregables:** preaviso y recepción, romana (peso bruto/tara/neto, comparación con declarado, tolerancias), lotes e items, ubicaciones (patio/bloque/rack/nivel/posición), movimientos, picking, staging y despacho.
**Hito:** una unidad con gate-in se recibe, se pesa, se inventaría y se ubica, generando acta y movimiento.

### Fase 7 — Gobernanza SIDUNEA (Sprint 13)

**Entregables:** SIDUNEA Mirror, BL/manifiesto/DUA/DEC_HEAD/DEC_ITEM/ARR-ACT/P-SAL referenciales, versionado, estados referenciales, evidencias y discrepancias.
**Hito:** se registran documentos aduaneros referenciales asociados al expediente, siempre marcados como no oficiales.

### Fase 8 — Control y auditoría (Sprint 14)

**Entregables:** reglas de auditoría configurables, ejecución de auditoría cruzada, hallazgos por severidad, semáforo (verde/amarillo/rojo), soft-lock y liberaciones aprobadas, timeline consolidado.
**Hito:** una diferencia de peso fuera de tolerancia genera hallazgo crítico, cambia el semáforo y crea soft-lock que bloquea el gate-out.

### Fase 9 — Finanzas (Sprint 15)

**Entregables:** pricing y acumulación de almacenamiento, cotización definitiva, órdenes a facturas, payment intents, pagos manuales, cuentas por cobrar y pagar, comisiones y settlements.
**Hito:** una orden se factura, el cliente paga, se calcula comisión y se genera un settlement aprobable por proveedor.

### Fase 10 — Dashboards, reportes y SEO (Sprint 16)

**Entregables:** dashboards configurables por rol y sus widgets, reportes y KPIs por actor, registro de módulos/páginas/subpáginas, SEO y búsqueda.
**Hito:** cada rol ve su dashboard con KPIs reales conectados a sus fuentes de datos.

### Fase 11 — Hardening y despliegue (Sprint 17)

**Entregables:** pruebas E2E del escenario completo, revisión de seguridad, performance y tuning de índices, backups y restore probados, documentación de handoff y despliegue.
**Hito:** el escenario E2E de validación (registro → cierre de expediente → reporte) pasa de extremo a extremo.

---

## 9. Equipo y responsabilidades

| Rol de proyecto | Responsabilidad principal |
|---|---|
| Product Owner | Backlog, prioridades, criterios de aceptación, validación funcional |
| Tech Lead / Arquitecto | Arquitectura, decisiones técnicas, revisión de código, consistencia |
| Frontend (React) | Dashboards, rutas por rol, formularios Zod, estado, integración API |
| Backend (NestJS) | Módulos, servicios, RBAC/ABAC, eventos, repositorios, APIs |
| Base de datos (PostgreSQL) | Modelo, migraciones, índices, RLS, performance, respaldos |
| UX/UI | Wireframes, prototipos, design system, accesibilidad |
| QA | Plan de pruebas, casos, E2E, regresión, data demo |
| DevOps | CI/CD, infraestructura, monitoreo, health checks, despliegue |
| Seguridad | Políticas, revisión de accesos, gestión de secretos, incidentes |
| Cumplimiento / Gobernanza | Reglas SIDUNEA referenciales, auditoría, trazabilidad |

---

## 10. Definition of Done (criterios de aceptación globales)

Una historia de usuario se considera terminada cuando cumple, de forma verificable:

- Funcionalidad implementada según criterios de aceptación de la historia.
- Validación de entrada con Zod/DTO en frontend y backend.
- Permisos RBAC y reglas ABAC aplicados backend-first; ocultamiento frontend complementario.
- Eventos de dominio emitidos y audit trail registrado.
- Estados y transiciones respetan la máquina de estados definida en `Rules.md`.
- Cero hardcoding: roles, estados, workflows, catálogos, tarifas y reglas provienen de tablas/parámetros.
- Pruebas unitarias e integración relevantes en verde; caso E2E afectado, cubierto.
- Sin exposición de datos sensibles (costos, márgenes, comisiones, rutas de archivo, payloads internos) a roles no autorizados.
- Migraciones reversibles, índices necesarios y consultas sin *full scans* sobre inventario, documentos y auditoría.
- Documentación mínima actualizada (changelog, decision log si aplica).

---

## 11. Estrategia de pruebas

- **Unitarias:** servicios de dominio, reglas de pricing, cálculo de comisión, validaciones cruzadas.
- **Integración:** controllers + guards + policies + repositorios contra base de datos de prueba.
- **E2E:** el escenario completo de 32 pasos (registro de importador → validación → expediente → documentos → cita TOS → gate-in → recepción → romana → inventario → DUA → auditoría → semáforo verde → cotización → orden → invoice → pago → P-SAL → despacho → gate-out → comisión → settlement → cierre → reporte).
- **Seguridad:** pruebas de aislamiento por empresa (ABAC), escalamiento de privilegios y visibilidad financiera.
- **Datos:** *seeds* y data demo parametrizables para QA y demostraciones.

---

## 12. Estrategia de despliegue y DevOps

CI/CD construye frontend y backend de forma independiente. Cada release pasa health checks de API, base de datos y storage. Se mantienen backups de PostgreSQL y del file storage con pruebas de restauración periódicas. Las migraciones se versionan y aplican mediante un rol de base de datos exclusivo (`marketplace_migrator`). Los secretos se cifran y nunca se exponen en repositorio ni en respuestas de la API.

---

## 13. Gestión de riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Confusión entre referencia SIDUNEA y acto oficial | Alto (legal) | Marcar `is_official = FALSE` por constraint; leyendas claras; auditoría referencial |
| Inconsistencia de stack (MySQL vs PostgreSQL) | Medio | Fijar PostgreSQL como canónico; aislar tipos específicos vía TypeORM |
| Hardcoding de reglas/estados | Alto | Catálogos, parámetros, feature flags y workflows obligatorios; revisión en DoD |
| Fuga de datos sensibles entre empresas | Alto | ABAC backend-first, RLS, pruebas de aislamiento |
| Bloqueos operativos sin trazabilidad | Alto | Soft-lock con razón, aprobador y audit trail; liberaciones registradas |
| Diferencias físicas vs documentales no detectadas | Alto | Validaciones cruzadas obligatorias y semáforo automático |
| Acoplamiento a integraciones externas | Medio | Patrón `Core → Integration Hub → Adapter → Provider` con feature flags |
| Pérdida de evidencia documental | Alto | Versionado, hash, retención y prohibición de borrado físico no autorizado |

---

## 14. Dependencias

- Definición y carga de catálogos base (servicios, categorías, estados, tipos documentales, tarifas).
- Disponibilidad del modelo de datos (`BD.md`) y de las reglas (`Rules.md`) antes de implementar cada módulo.
- Reglas de tolerancia de peso, vigencias de tarifas y políticas de bloqueo definidas por negocio.
- File storage seguro disponible desde la fase de documentos.

---

## 15. Métricas de éxito y KPIs

- **Operativos:** tiempo de ciclo del expediente, permanencia en patio/almacén, tasa de no-show, productividad de gates y despachos.
- **Documentales:** porcentaje de documentos completos a tiempo, tasa de discrepancias críticas, tiempo de resolución de hallazgos.
- **Comerciales/financieros:** tasa de conversión de cotización a orden, cobranza, saldos pendientes, comisiones y settlements liquidados.
- **Plataforma:** adopción por rol, disponibilidad, eventos auditados, integridad de trazabilidad.

---

## 16. Gobernanza del proyecto

Todo cambio arquitectónico se registra en un *decision log*. Cada release actualiza el *changelog*. El *data dictionary* y los esquemas Zod/JSON Schema permanecen sincronizados con las entidades. La trazabilidad (audit trail, decisiones, versiones documentales, transacciones, hallazgos, liberaciones, eventos críticos) no se borra físicamente sin política autorizada.

---

## 17. Resultado esperado

Al cierre del plan, la plataforma debe lograr que cada actor vea únicamente lo necesario, cada proceso tenga dueño, cada transición tenga precondiciones, cada documento tenga versión, cada dato físico pueda conciliarse, cada excepción genere evidencia, cada bloqueo tenga razón, cada liberación tenga aprobación, cada precio sea reproducible, cada pago sea trazable, cada expediente tenga timeline, cada conexión sea segura y cada módulo pueda evolucionar sin romper el núcleo.
