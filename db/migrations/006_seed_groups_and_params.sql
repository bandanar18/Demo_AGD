-- ============================================================================
-- Migración 006: Seeds base — grupos/roles, parámetros, feature flags
-- Fase 0 — Sprint 00
-- Referencia: Rules.md §3 (10 grupos de actores) y §8 (semáforo)
--
-- Idempotente vía ON CONFLICT.
-- ============================================================================

-- ---------- res_groups: 10 grupos × roles (Rules.md §3) ----------
INSERT INTO odoo_ref.res_groups (name, category, description) VALUES
    -- 3.1 Usuarios públicos
    ('public.visitor',                 'public',          'Visitante público — navegación y consulta de marketplace.'),
    ('public.registered_unverified',   'public',          'Usuario registrado sin empresa validada.'),

    -- 3.2 Clientes del marketplace
    ('customer.importer',              'customer',        'Importador.'),
    ('customer.exporter',              'customer',        'Exportador.'),
    ('customer.company_admin',         'customer',        'Administrador de empresa cliente.'),
    ('customer.operator',              'customer',        'Operador de empresa cliente.'),
    ('customer.commercial_approver',   'customer',        'Aprobador comercial del cliente.'),
    ('customer.finance_user',          'customer',        'Usuario financiero del cliente.'),

    -- 3.3 Agencias aduanales
    ('customs.agency_admin',           'customs',         'Administrador de agencia aduanal.'),
    ('customs.agent',                  'customs',         'Agente aduanal.'),
    ('customs.document_reviewer',      'customs',         'Revisor documental aduanal.'),
    ('customs.coordinator',            'customs',         'Coordinador aduanal.'),

    -- 3.4 AGD y almacén
    ('agd.admin',                      'agd',             'Administrador AGD.'),
    ('agd.warehouse_supervisor',       'agd',             'Supervisor de almacén.'),
    ('agd.reception_operator',         'agd',             'Operador de recepción.'),
    ('agd.scale_operator',             'agd',             'Operador de romana.'),
    ('agd.wms_operator',               'agd',             'Operador WMS.'),
    ('agd.dispatch_operator',          'agd',             'Operador de despacho.'),
    ('agd.inspector',                  'agd',             'Inspector de mercancía.'),

    -- 3.5 Operación portuaria y TOS
    ('tos.admin',                      'tos',             'Administrador TOS.'),
    ('tos.appointment_planner',        'tos',             'Planificador de citas.'),
    ('tos.gate_operator',              'tos',             'Operador de gate.'),
    ('tos.yard_operator',              'tos',             'Operador de patio.'),
    ('tos.dock_operator',              'tos',             'Operador de muelle.'),
    ('tos.container_controller',       'tos',             'Controlador de contenedores.'),

    -- 3.6 Transporte
    ('carrier.admin',                  'carrier',         'Administrador de transportista.'),
    ('carrier.dispatcher',             'carrier',         'Planificador de transporte.'),
    ('carrier.driver',                 'carrier',         'Conductor.'),
    ('carrier.tracking_operator',      'carrier',         'Operador de seguimiento.'),

    -- 3.7 Otros proveedores
    ('provider.shipping_line',         'provider',        'Naviera.'),
    ('provider.consolidator',          'provider',        'Consolidador de carga.'),
    ('provider.inspection',            'provider',        'Empresa de inspección.'),
    ('provider.complementary',         'provider',        'Proveedor de servicios auxiliares.'),

    -- 3.8 Auditoría y cumplimiento
    ('audit.document_auditor',         'audit',           'Auditor documental.'),
    ('audit.compliance_officer',       'audit',           'Oficial de cumplimiento.'),
    ('audit.release_approver',         'audit',           'Aprobador de liberaciones.'),
    ('audit.institutional_observer',   'audit',           'Observador institucional autorizado.'),

    -- 3.9 Comercial y finanzas
    ('finance.commercial_exec',        'finance',         'Ejecutivo comercial.'),
    ('finance.commercial_manager',     'finance',         'Gerente comercial.'),
    ('finance.financial_operator',     'finance',         'Operador financiero.'),
    ('finance.financial_manager',      'finance',         'Gerente financiero.'),
    ('finance.settlement_approver',    'finance',         'Aprobador de settlement.'),

    -- 3.10 Administración de plataforma
    ('platform.superadmin',            'platform',        'Superadministrador del sistema.'),
    ('platform.functional_admin',      'platform',        'Administrador funcional (catálogos, workflows).'),
    ('platform.security_admin',        'platform',        'Administrador de seguridad.'),
    ('platform.support',               'platform',        'Soporte técnico.'),
    ('platform.qa_devops',             'platform',        'QA / Demo / DevOps.')
ON CONFLICT (name) DO NOTHING;

-- ---------- ir_config_parameter: parámetros base (cero hardcoding) ----------
INSERT INTO odoo_ref.ir_config_parameter (key, value, value_type, description) VALUES
    -- Semáforo (Rules.md §8.1) — colores parametrizados, no fijos
    ('semaphore.color.green',          '#16a34a',                          'string',  'Color HEX del estado verde del semáforo.'),
    ('semaphore.color.yellow',         '#eab308',                          'string',  'Color HEX del estado amarillo del semáforo.'),
    ('semaphore.color.red',            '#dc2626',                          'string',  'Color HEX del estado rojo del semáforo.'),

    -- Tolerancias de validación cruzada (Rules.md §9)
    ('audit.weight_tolerance.percent', '2.0',                              'float',   'Tolerancia porcentual de diferencia de peso DUA vs romana.'),
    ('audit.weight_tolerance.kg_min',  '50',                               'integer', 'Diferencia mínima absoluta en kg para considerar discrepancia.'),

    -- Auth / JWT (Rules.md §12)
    ('auth.password.min_length',       '12',                               'integer', 'Longitud mínima de contraseña.'),
    ('auth.password.require_symbols',  'true',                             'boolean', 'Exigir símbolos en contraseña.'),
    ('auth.session.idle_minutes',      '60',                               'integer', 'Inactividad antes de invalidar sesión.'),

    -- Archivos
    ('storage.max_upload_mb',          '50',                               'integer', 'Tamaño máximo de archivo cargable.'),
    ('storage.allowed_mime_types',     '["application/pdf","image/jpeg","image/png","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-excel","application/zip"]', 'json', 'MIME types permitidos para evidencias.'),

    -- Localización
    ('locale.default',                 'es_VE',                            'string',  'Idioma por defecto.'),
    ('locale.timezone',                'America/Caracas',                  'string',  'Zona horaria por defecto.'),
    ('locale.currency',                'USD',                              'string',  'Moneda por defecto para pricing.'),

    -- Soft-lock (Rules.md §8.2)
    ('soft_lock.requires_evidence',    'true',                             'boolean', 'Exigir evidencia documental al solicitar liberación.'),
    ('soft_lock.require_approver',     'true',                             'boolean', 'Toda liberación exige aprobación de rol audit.release_approver.')
ON CONFLICT (key) DO NOTHING;

-- ---------- Feature flags iniciales ----------
INSERT INTO marketplace.feature_flag (key, enabled, description) VALUES
    ('integration.sidunea_live',       FALSE, 'Conexión directa con SIDUNEA. Desactivado en MVP por diseño.'),
    ('integration.odoo_sync',          FALSE, 'Sincronización con instancia Odoo. Desactivado por diseño.'),
    ('integration.payment_gateway',    FALSE, 'Pasarela de pago externa. Activar al integrar adapter.'),
    ('integration.email',              FALSE, 'Notificaciones por email. Activar tras configurar SMTP.'),
    ('integration.whatsapp',           FALSE, 'Notificaciones por WhatsApp.'),
    ('feature.mfa_2fa',                FALSE, 'Autenticación de doble factor.'),
    ('feature.ocr_documents',          FALSE, 'OCR sobre documentos cargados.'),
    ('feature.public_api',             FALSE, 'API pública para terceros.')
ON CONFLICT (key) DO NOTHING;

-- ---------- RBAC inicial: superadmin tiene acceso total ----------
-- Modelos base mínimos a registrar. Se irán añadiendo por módulo.
INSERT INTO odoo_ref.ir_model_access (name, model_name, group_id, perm_read, perm_write, perm_create, perm_unlink)
SELECT
    'superadmin.full.' || m.model_name,
    m.model_name,
    g.id,
    TRUE, TRUE, TRUE, TRUE
FROM odoo_ref.res_groups g
CROSS JOIN (VALUES
    ('res.partner'),
    ('res.users'),
    ('res.groups'),
    ('ir.model.access'),
    ('ir.rule'),
    ('ir.config_parameter'),
    ('marketplace.audit_log'),
    ('marketplace.feature_flag')
) AS m(model_name)
WHERE g.name = 'platform.superadmin'
ON CONFLICT DO NOTHING;
