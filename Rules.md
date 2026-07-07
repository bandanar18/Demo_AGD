# Rules.md

## Reglas de Negocio, Roles y Gobernanza — Marketplace Logístico AGD bajo SIDUNEA

**Proyecto:** Marketplace Logístico AGD
**Capas:** Marketplace AGD + TOS + WMS + Gobernanza SIDUNEA + Motor de Control y Trazabilidad
**Versión:** 1.0
**Documentos relacionados:** `Plan.md`, `Design.md`, `BD.md`

---

## 1. Objetivo del documento

Definir las reglas rectoras, el catálogo de roles, las matrices RBAC y ABAC, las reglas de negocio, las máquinas de estado, las reglas de semáforo y soft-lock, las validaciones cruzadas obligatorias, las reglas de gobernanza SIDUNEA referencial, las reglas financieras, de seguridad y de trazabilidad, y el manejo de excepciones. Este documento es el **contrato de comportamiento** del sistema.

---

## 2. Reglas rectoras

### 2.1 Sistema propio

El Marketplace Logístico AGD utiliza frontend propio (React.js), backend propio (NestJS), base de datos propia (PostgreSQL), modelos normalizados propios, expedientes/documentos/FUR propios y reglas, estados y workflows propios.

### 2.2 Odoo como referencia conceptual

Las tablas y nombres de Odoo se usan únicamente como referencia para normalización, nomenclatura, organización de entidades y separación de partners, productos, servicios, órdenes, facturas y pagos. **No existe** dependencia de Odoo, conexión con una instancia, sincronización automática, lectura/escritura en base Odoo ni uso obligatorio del ERP.

### 2.3 Gobernanza SIDUNEA referencial

La gobernanza SIDUNEA se representa mediante documentos maestros, plantillas, reglas de validación, SIDUNEA Mirror, conciliación documental, auditoría referencial y trazabilidad. Dentro del MVP **no existe** conexión directa con SIDUNEA, modificación o sustitución del sistema oficial, declaración oficial automática ni validación jurídica automática. La validación oficial corresponde a SENIAT/SIDUNEA por sus canales autorizados.

### 2.4 Cero hardcoding

No deben quedar codificados de forma fija: roles, permisos, estados, workflows, catálogos, tipos documentales, tarifas, comisiones, monedas, unidades, tolerancias, plantillas, reglas de notificación, reglas de auditoría, formatos de exportación, colores del semáforo ni límites de archivos. Todo depende de catálogos, parámetros, feature flags, workflows, reglas configurables y políticas RBAC/ABAC.

---

## 3. Catálogo de roles

El sistema organiza a los actores en diez grupos. Los roles no se codifican fijos: se administran en tablas (`res_groups`, relaciones de usuario y reglas de acceso).

### 3.1 Usuarios públicos

| Rol | Puede | No puede |
|---|---|---|
| **Visitante** | Navegar el home, buscar servicios, consultar proveedores y perfiles públicos, ver promociones y plantillas públicas, acceder a ayuda, iniciar registro | Crear expedientes, ver datos privados, consultar inventario, ver documentos confidenciales, realizar acciones financieras |
| **Usuario registrado sin empresa validada** | Completar perfil, registrar empresa, cargar recaudos, solicitar validación, guardar favoritos, abrir tickets | Operar hasta ser vinculado a una empresa y rol autorizado |

### 3.2 Clientes del marketplace

| Rol | Responsabilidad |
|---|---|
| **Importador** | Registrar importaciones, crear expedientes, cargar documentos, seleccionar proveedores, solicitar cotizaciones, aprobar condiciones, pagar, dar seguimiento, recibir mercancía, cerrar expediente |
| **Exportador** | Crear exportación, coordinar ingreso de mercancía, solicitar almacenamiento, gestionar documentos, contratar transporte, aprobar cotizaciones, confirmar despacho, seguir embarque |
| **Administrador de empresa cliente** | Usuarios de su empresa, invitaciones, scopes internos, centros de costo, aprobadores, información fiscal, límites de aprobación, métodos de pago |
| **Operador de empresa cliente** | Crear expedientes, cargar documentos, solicitar servicios, consultar estados (no necesariamente aprobar cotizaciones ni pagar) |
| **Aprobador comercial del cliente** | Revisar, aprobar, rechazar o solicitar modificación de cotizaciones; consultar órdenes; validar facturas |
| **Usuario financiero del cliente** | Consultar invoices, crear intención de pago, descargar comprobantes, revisar cuentas por cobrar, conciliar pagos propios |

### 3.3 Agencias aduanales

| Rol | Gestiona |
|---|---|
| **Administrador de agencia aduanal** | Perfil de agencia, agentes, expedientes asignados, permisos, servicios, tarifas internas visibles, documentos |
| **Agente aduanal** | Manifiesto, BL, DUA, DEC_HEAD, DEC_ITEM, ARR, ACT, P-SAL, observaciones, correcciones, conciliaciones |
| **Revisor documental aduanal** | Revisar campos, validar anexos, señalar errores, devolver documentos, emitir observaciones |
| **Coordinador aduanal** | Asignar expedientes, revisar carga de trabajo, aprobar documentos internos, gestionar escalaciones, monitorear plazos |

### 3.4 AGD y almacén

| Rol | Ejecuta / gestiona |
|---|---|
| **Administrador AGD** | Perfil institucional, almacenes, operadores, zonas, servicios, capacidades, horarios, reglas operativas, reportes |
| **Supervisor de almacén** | Recepciones, asignaciones, ubicaciones, inventario, bloqueos, movimientos, despachos, incidencias |
| **Operador de recepción** | Check-in, conteo, inspección visual, registro de daños, acta de recepción, evidencia fotográfica |
| **Operador de romana** | Peso bruto, tara, peso neto, ticket, evidencia, comparación con valores declarados |
| **Operador WMS** | Creación de lote, identificación, put-away, ubicación, movimientos, picking, inventarios cíclicos |
| **Operador de despacho** | Preparación, verificación, asociación con P-SAL, entrega, confirmación de salida, evidencia |
| **Inspector de mercancía** | Inspección, registro de condición, daños, discrepancias, fotografías, observaciones |

### 3.5 Operación portuaria y TOS

| Rol | Gestiona / ejecuta |
|---|---|
| **Administrador TOS** | Terminales, patios, puertas, muelles, calendarios, slots, reglas de acceso, turnos |
| **Planificador de citas** | Disponibilidad, aprobación de citas, reasignaciones, cancelaciones, prioridades |
| **Operador de gate** | Validación de QR, vehículo y conductor, gate-in, gate-out, incidencias |
| **Operador de patio** | Cola, posición, permanencia, reasignación, movimientos internos |
| **Operador de muelle** | Asignación de muelle, buque, carga/descarga, eventos, tiempos |
| **Controlador de contenedores** | Número, precinto, estado, ubicación, peso, daños, movimientos |

### 3.6 Transporte

| Rol | Gestiona / puede |
|---|---|
| **Administrador de transportista** | Empresa, flota, conductores, documentos, seguros, servicios, zonas, disponibilidad |
| **Planificador de transporte** | Asignación de unidad y conductor, ruta, horario, cita, retiro, entrega |
| **Conductor** | Ver viaje y cita, mostrar QR, confirmar llegada, adjuntar evidencia, reportar incidencia, confirmar retiro/entrega |
| **Operador de seguimiento** | Monitorear viajes, retrasos, incidencias, estados, comunicaciones |

### 3.7 Otros proveedores

| Rol | Gestiona |
|---|---|
| **Naviera** | Servicios, rutas, escalas, disponibilidad referencial, BL asociados, información de viaje |
| **Consolidador de carga** | Consolidaciones, desconsolidaciones, house BL, agrupación de mercancías, distribución de bultos |
| **Empresa de inspección** | Solicitud, agenda, inspector, resultados, evidencias, certificados |
| **Proveedor de servicios auxiliares** | Embalaje, reembalaje, fumigación, certificación, seguridad, manipulación, mantenimiento, servicios tecnológicos |

### 3.8 Auditoría y cumplimiento

| Rol | Gestiona / puede |
|---|---|
| **Auditor documental** | Reglas, comparaciones, hallazgos, evidencia, subsanación, cierre |
| **Oficial de cumplimiento** | Riesgo, alertas, excepciones, revisión de actores, autorizaciones, políticas |
| **Aprobador de liberaciones** | Revisar soft-lock, aprobar/rechazar liberación, solicitar evidencia adicional, registrar decisión |
| **Observador institucional autorizado** | Consultar operaciones, documentos autorizados, trazabilidad y discrepancias; generar reportes (no modifica datos operativos sin permiso específico) |

### 3.9 Comercial y finanzas

| Rol | Gestiona |
|---|---|
| **Ejecutivo comercial** | Oportunidades, solicitudes, cotizaciones, clientes, seguimiento, negociación |
| **Gerente comercial** | Tarifas, reglas de pricing, descuentos, recargos, aprobaciones, márgenes |
| **Operador financiero** | Órdenes, invoices, payment intents, pagos manuales, cuentas por cobrar y por pagar |
| **Gerente financiero** | Proveedores de pago, reglas de comisión, liquidaciones, ajustes, aprobación financiera, reportes |
| **Aprobador de settlement** | Revisar, aprobar, rechazar o solicitar corrección de liquidaciones |

### 3.10 Administración de plataforma

| Rol | Gestiona |
|---|---|
| **Superadministrador** | Administración global: usuarios, empresas, roles, permisos, catálogos, parámetros, workflows, feature flags, plantillas, seguridad, auditoría, reportes e integraciones futuras |
| **Administrador funcional** | Catálogos, parámetros, workflows, tipos documentales, plantillas, estados, reglas |
| **Administrador de seguridad** | Roles, permisos, políticas, accesos, sesiones, incidentes, revisiones |
| **Soporte técnico** | Tickets, diagnóstico, incidencias, comunicaciones, escalaciones |
| **QA / Demo / DevOps** | Pruebas, data demo, health checks, releases, despliegue, backups, restore, monitoreo |

---

## 4. Matriz RBAC resumida

| Rol | Expedientes | Documentos | TOS | WMS | SIDUNEA | Auditoría | Pricing | Finanzas | Config. |
|---|---|---|---|---|---|---|---|---|---|
| Visitante | No | No | No | No | Público limitado | No | No | No | No |
| Importador/Exportador | Propios | Propios | Solicitud/consulta | Consulta propia | Consulta limitada | Hallazgos propios | Solicita/aprueba | Propia | Perfil |
| Agente Aduanal | Asignados | Gestión | Consulta | Consulta | Gestión autorizada | Responde | Consulta | Limitada | No |
| AGD/WMS | Asignados | Evidencias | Consulta | Gestión | Consulta | Evidencia | Consulta | Limitada | Operativa |
| Transportista | Asignados | Transporte | Gestión asignada | Limitada | No | Incidencias | Consulta | Propia | Flota |
| TOS | Asignados | Acceso | Gestión | Consulta | Limitada | Eventos | No | No | Operativa |
| Auditor | Autorizados | Consulta | Consulta | Consulta | Consulta | Gestión | Consulta | Consulta autorizada | Reglas |
| Comercial | Autorizados | Consulta | Consulta | Consulta | Consulta limitada | Consulta | Gestión | Consulta | Tarifas |
| Finanzas | Autorizados | Consulta | No | Consulta | No | Consulta | Consulta | Gestión | Financiera |
| Superadmin | Total | Total | Total | Total | Total | Total | Total | Total | Total |

---

## 5. Reglas ABAC obligatorias

El acceso se filtra por atributos: `company_id`, `actor_id`, `operator_id`, `warehouse_id`, `terminal_id`, `provider_company_id`, `customer_company_id`, `logistics_case_id`, `assigned_user_id`, `role_scope`, `sensitivity_level`, `document_visibility`, `financial_visibility`, `internal_only`.

Reglas mínimas:

1. Un cliente no puede ver expedientes de otra empresa.
2. Un agente solo ve expedientes asignados.
3. Un almacén solo ve operaciones de sus instalaciones.
4. Un transportista solo ve viajes asignados.
5. Un proveedor solo ve settlements propios.
6. Un usuario sin permiso financiero no ve costos, márgenes ni comisiones.
7. Un usuario sin permiso sensible no ve el payload interno de auditoría.
8. Un usuario institucional solo ve información dentro del alcance autorizado.

---

## 6. Reglas de negocio principales

1. Una operación debe ser de importación **o** exportación, nunca ambas simultáneamente.
2. El Marketplace **nunca** marca una referencia SIDUNEA como oficial (`is_official = FALSE` por constraint).
3. No se programa retiro sin referencia de levante y documentos críticos.
4. No se registra gate-out sin pase de salida (P-SAL) válido.
5. No se cierra una operación con diferencias abiertas.
6. Toda recepción genera acta y movimiento de inventario.
7. Toda relocalización conserva origen, destino, motivo y responsable.
8. Todo cambio documental crítico genera auditoría.
9. Pagos, comisiones y liquidaciones se separan por proveedor.
10. Estados, módulos, páginas, dashboards y reglas se parametrizan en tablas.

Reglas operativas complementarias:

- El WMS no inicia recepción formal sin gate-in válido u override operativo autorizado y auditado.
- El despacho y el gate-out exigen P-SAL válido, inventario disponible, picking completo, vehículo autorizado, semáforo permitido, sin soft-lock bloqueante y condiciones financieras cumplidas según política.
- Todo documento crítico tiene versión; las versiones anteriores se conservan.

---

## 7. Máquinas de estado

### 7.1 Expediente

```text
draft → submitted → documentation_pending → operational_planning → in_transit
→ gate_in → received → customs_processing → audit_pending → blocked / ready
→ quoted → ordered → invoiced → paid → dispatch_ready → gate_out → closed → archived
```

### 7.2 Documento

```text
required → pending_upload → uploaded → under_review → approved → rejected
→ correction_requested → replaced → expired → archived
```

### 7.3 Cita TOS

```text
requested → pending_confirmation → confirmed → checked_in → gate_in_completed
→ in_yard → service_completed → gate_out_completed → closed
Alternos: cancelled · no_show · rejected · rescheduled
```

### 7.4 Recepción WMS

```text
planned → awaiting_gate_in → in_progress → weighing → inspection → completed
→ inventory_created → closed
```

### 7.5 Inventario (item)

```text
pending_receipt · received · available · reserved · blocked · inspection
· damaged · picked · dispatched
```

### 7.6 Cotización

```text
draft → calculated → sent → approved → converted_to_order
Alternos: rejected · expired · cancelled
```

### 7.7 Orden

```text
draft → confirmed → in_progress → invoiced → partially_paid → paid → completed → closed
```

### 7.8 Invoice

```text
draft → issued → partially_paid → paid → overdue → adjusted → closed
```

### 7.9 Settlement

```text
draft → calculated → pending_approval → approved → paid → closed
```

---

## 8. Reglas de semáforo y soft-lock

### 8.1 Semáforo

| Color | Condiciones |
|---|---|
| **Verde** | Documentos completos · sin discrepancias críticas · inventario conciliado · P-SAL válido · pagos/condiciones cumplidas |
| **Amarillo** | Advertencias · diferencias dentro de tolerancia · documentos por vencer · observaciones no bloqueantes |
| **Rojo** | Documento crítico faltante · discrepancia fuera de tolerancia · P-SAL inválido · soft-lock · riesgo · bloqueo financiero u operativo |

### 8.2 Soft-lock

Se crea un soft-lock cuando existe un hallazgo crítico, una política lo exige, falta un documento esencial, existe una discrepancia grave, hay riesgo de salida o un aprobador lo activa. El soft-lock bloquea el gate-out y exige una **solicitud de liberación** que debe ser aprobada y registrada. Toda liberación re-ejecuta la auditoría.

---

## 9. Validaciones cruzadas obligatorias

| Validación | Fuente A | Fuente B | Resultado esperado |
|---|---|---|---|
| Peso | DUA/BL | Ticket de romana | Diferencia dentro de tolerancia |
| Bultos | BL/Manifiesto | Recepción WMS | Coincidencia o hallazgo |
| Contenedor | BL | Gate/WMS | Número y precinto coherentes |
| Mercancía | DEC_ITEM | Inventario | Descripción/cantidad coherente |
| Autorización | P-SAL | Despacho | Mercancía autorizada |
| Vehículo | Cita TOS | Gate-out | Unidad autorizada |
| Pago | Invoice | Payment Transaction | Saldo actualizado |
| Storage | Inventario | Pricing | Días/cantidad/tarifa correctos |
| Comisión | Orden/Invoice | Regla | Cálculo reproducible |
| Settlement | Comisión | Payable | Monto neto correcto |

Resultado de cada hallazgo: `informational`, `warning` o `critical`.

---

## 10. Reglas de gobernanza SIDUNEA referencial

- Toda referencia SIDUNEA registra número, estado, evidencia y trazabilidad, pero **no genera actos aduaneros oficiales**.
- La correspondencia documental es: BL → manifiesto → DUA → DEC_HEAD/DEC_ITEM → ARR/ACT → P-SAL.
- Las tablas de gobernanza referencial restringen cambios directos y conservan estado, versiones y discrepancias.
- El canal y la selectividad se registran como referenciales.
- Los datos oficiales deben validarse en los canales autorizados por SENIAT/SIDUNEA.

---

## 11. Reglas financieras

### 11.1 Pricing

Se identifican servicios ejecutados o estimados, se buscan tarifas vigentes, se calcula almacenamiento (por días/cantidad/peso/volumen/ubicación/tipo de carga), se aplican recargos y descuentos, se genera un *breakdown* y se crea la cotización. Si cambia, se versiona. El cálculo debe ser **reproducible**.

### 11.2 Facturación y pago

La orden genera invoice copiando líneas; se asigna numeración, se emite, se crea cuenta por cobrar y *payment intent*, se registra el pago y se actualiza el saldo. Un pago incompleto deja la invoice en `partially_paid` y la orden puede permanecer bloqueada según política.

### 11.3 Comisión y settlement

Se determina la base, se aplican reglas de comisión, se genera el cálculo, se crea el settlement, se aprueba, se crea cuenta por pagar y se marca pagado. Comisiones y settlements se **separan por proveedor** y deben ser reproducibles.

---

## 12. Reglas de seguridad

- **Autenticación:** JWT, refresh token, expiración, revocación, recuperación y 2FA futura.
- **Autorización:** RBAC y ABAC backend-first; guard por permiso, policy por entidad; ocultamiento frontend complementario.
- **Datos sensibles:** proteger credenciales, identificaciones, información financiera, costos, márgenes, comisiones, referencias bancarias, rutas de archivos, payloads internos y datos institucionales.
- **Archivos:** validar formato y tamaño, calcular hash, acceso temporal, descarga autorizada, retención y antivirus futuro.

---

## 13. Reglas de trazabilidad y auditoría

Cada operación registra: usuario, empresa, rol, permiso, entidad, FUR, acción, estado anterior, estado nuevo, fecha/hora, origen, correlation ID, metadata, evidencia y resultado.

No se borran físicamente sin política autorizada: audit trail, decisiones, versiones documentales, transacciones financieras, hallazgos, liberaciones y eventos críticos.

---

## 14. Manejo de excepciones

| Excepción | Comportamiento |
|---|---|
| **Documento rechazado** | Se bloquea el requisito, se notifica, se solicita corrección, se conserva versión anterior, se registra razón |
| **No-show TOS** | La cita pasa a no-show, se libera el slot, se notifica, puede generar recargo y requiere reprogramación |
| **Diferencia de peso** | Auditoría genera hallazgo, cambia el semáforo, puede crear soft-lock y exige explicación/evidencia |
| **Inventario dañado** | El item pasa a damaged/blocked, se adjunta evidencia, se notifica y se excluye de despacho hasta resolución |
| **P-SAL inválido** | Despacho bloqueado, gate-out no permitido, se notifica a agente/cliente/auditor |
| **Pago incompleto** | Invoice en partially_paid, orden posiblemente bloqueada según política, se informa saldo |
| **Falla técnica** | Registrar correlation ID, no duplicar transacción, reintentar si corresponde, registrar error, activar soporte, conservar consistencia |

---

## 15. Reglas de notificación

| Evento | Destinatario | Canal MVP | Canal futuro |
|---|---|---|---|
| Usuario validado | Usuario | In-app | Email |
| Expediente creado | Cliente/operador | In-app | Email |
| Documento rechazado | Cliente/agente | In-app | Email/WhatsApp |
| Cita confirmada | Cliente/transportista | In-app | Email/SMS |
| Gate-in completado | Cliente/AGD | In-app | Push |
| Recepción completada | Cliente/agente | In-app | Email |
| Discrepancia crítica | Auditor/cliente/agente | In-app | Email/SMS |
| Soft-lock creado | Responsables | In-app | Email |
| Cotización enviada | Cliente | In-app | Email |
| Cotización aprobada | Comercial/finanzas | In-app | Email |
| Invoice emitida | Cliente | In-app | Email |
| Pago confirmado | Cliente/finanzas | In-app | Email |
| P-SAL listo | Cliente/AGD/transporte | In-app | Email/SMS |
| Gate-out completado | Cliente | In-app | Email |
| Settlement aprobado | Proveedor/finanzas | In-app | Email |

---

## 16. Regla final

```text
Toda acción del Marketplace Logístico AGD debe conectar:
USUARIO + ROL + EMPRESA + EXPEDIENTE + MÓDULO + DATO + WORKFLOW + EVENTO + AUDIT TRAIL + PERMISO.
```

Ninguna operación avanza sin cumplir sus precondiciones, sin dueño, sin trazabilidad y sin el permiso correspondiente.
