# Pendientes de desarrollo — Marketplace Logístico AGD

> Estado base: roadmap autoreportado ~85%. La app es amplia (casi todos los módulos
> tienen páginas). Lo que queda es estabilizar el flujo demo de punta a punta, cablear
> métricas, cerrar módulos a <100% y la fase de calidad/despliegue.
> Deuda raíz: varias entidades TypeORM divergen del esquema real de la BD (causa de los 500).

Última actualización: 2026-06-18

---

## Tier A — Estabilizar el flujo demo end-to-end  *(prioridad máxima)*
- [ ] **A1** Reiniciar el backend (puerto 3000) para cargar los fixes ya aplicados *(acción del usuario; `start:dev` recompila solo)*
- [x] **A2** ✅ Flujo cotización→orden→suborden funcionando. Se reescribió todo `OrdersService` (requestQuotation, getClient/ProviderQuotations, getQuotationById, updateQuotationPrice, acceptQuotation, getClientOrders, getProviderSuborders) en **SQL crudo** contra el esquema real (las entidades TypeORM divergen). Verificado: cliente ve 3 cotizaciones → acepta → crea orden + suborder; el proveedor ve la suborder. *(Nota: cargo/origin/destination/operationType no se persisten — la tabla real no tiene esas columnas; ver E1.)*
- [x] **A3** ✅ Checklist documental sembrado: 48 ítems + 25 customs_documents en las 8 operaciones, con estados variados (approved/under_review/uploaded/pending). Verificado: cada expediente muestra 6 documentos.
- [x] **A4** ✅ Sembrados: cotizaciones (3), semáforos (6, green/yellow/red), soft-locks (2), choferes (3), slots TOS (3), citas (4), gates (3), tickets de báscula (3). Se aplicó el fix proveedor↔partner (estilo WMS) en `TosService` y se vinculó el carrier al partner del operador AGD. *(Tablas inexistentes en BD: `transport_order`, `scale_ticket` (singular), `inventory_movement`, `case_semaphore` (singular) — ver E1. No hay persona transportista en el demo — ver C2.)*
- [x] **A5** ✅ Verificado por rol: cliente (cases 6, import 6, orders, quotations 3, invoices 5), aduana/staff (cases 6, import 8), almacén (inventory 6, zonas 4, ubic. 11, básculas 3, slots, citas 4), expediente (checklist 6 + semáforo + soft-locks), riesgos (alerts 4).

**➡ Tier A COMPLETO.** El flujo demo se ve de punta a punta en todos los roles existentes (falta reiniciar el backend de prod — A1).

## Tier B — Cablear dashboards y métricas reales
- [ ] **B1** Endpoints de agregación por rol (conteos de operaciones, expedientes, alertas, órdenes, inventario, ocupación, etc.).
- [ ] **B2** Cablear los 17 KPIs hardcodeados como `—` en `RoleDashboards.tsx`.
- [ ] **B3** `FinanceDashboardPage` — quitar mock restante y usar billing real.

## Tier C — Cerrar módulos por fase del roadmap (<100%)
- [ ] **C1** Fase 4 (Expedientes/Documentos, 65%): versionado documental, validación cruzada, automatización semáforo/soft-lock.
- [ ] **C2** Fase 5 (TOS): citas/slots/gates de punta a punta con datos.
- [ ] **C3** Fase 6 (WMS): recepción → inventario → despacho con báscula (visibilidad ya destrabada).
- [ ] **C4** Fases 7/8 (SIDUNEA / Control): matriz de discrepancias y reglas de auditoría operativas.
- [ ] **C5** Fase 9 (Finanzas, 90%): pagos y comisiones extremo a extremo.
- [ ] **C6** Fase 10 (SEO/Reportes): SEO del marketplace público, más reportes.

## Tier D — RBAC/ABAC y seguridad (principios no negociables)
- [ ] **D1** Auditar todos los controladores y agregar enforcement de permisos por rol/ownership (se hallaron endpoints sin guard; el update de servicios ya se corrigió).
- [ ] **D2** Audit trail en todas las mutaciones (no solo catálogo).

## Tier E — Deuda técnica transversal (raíz de los bugs)
- [ ] **E1** Reconciliar TODAS las entidades TypeORM con el esquema real y generar migraciones que alineen BD↔entidades (orders; antes provider_profile, logistics_order…).
- [ ] **E2** Unificar la convención de IDs proveedor ↔ partner (hoy parcheada en WMS y catálogo).

## Tier F — Hardening y despliegue (Fase 11, ~65%)
- [ ] **F1** Ampliar cobertura de tests (unit + e2e).
- [ ] **F2** Nginx producción, CI/CD (GitHub Actions), Docker.
- [ ] **F3** Observabilidad/logging, backups (rate limiting ya está).

---

### Secuencia recomendada
**A → B → E → C → D → F.** Tier A y B dan el mayor retorno visible (demo completo).
Tier E conviene temprano porque la divergencia entidad↔BD seguirá generando 500 en cada módulo nuevo.
