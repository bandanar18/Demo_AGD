-- =============================================================================
-- Migration 009 — Phase 1 parameter seeds
-- Phase 1 · Sprints 02-03 · Identidad y Actores
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Provider status values (parametrized, not hardcoded)
-- ---------------------------------------------------------------------------
INSERT INTO odoo_ref.ir_config_parameter (key, value, description)
VALUES
    ('marketplace.provider.status.pending',    'pending',    'Proveedor registrado, pendiente de verificación'),
    ('marketplace.provider.status.verified',   'verified',   'Proveedor verificado y habilitado'),
    ('marketplace.provider.status.suspended',  'suspended',  'Proveedor suspendido temporalmente'),
    ('marketplace.provider.status.rejected',   'rejected',   'Proveedor rechazado en verificación'),
    ('marketplace.provider.status.inactive',   'inactive',   'Proveedor inactivo por decisión propia o administrativa')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description;

-- ---------------------------------------------------------------------------
-- Provider types (parametrized)
-- ---------------------------------------------------------------------------
INSERT INTO odoo_ref.ir_config_parameter (key, value, description)
VALUES
    ('marketplace.provider.type.agd',           'agd',           'Almacén General de Depósito'),
    ('marketplace.provider.type.carrier',        'carrier',       'Transportista'),
    ('marketplace.provider.type.customs_agent',  'customs_agent', 'Agente Aduanal'),
    ('marketplace.provider.type.consolidator',   'consolidator',  'Consolidador de Carga'),
    ('marketplace.provider.type.shipping_line',  'shipping_line', 'Naviera / Línea Marítima'),
    ('marketplace.provider.type.port_operator',  'port_operator', 'Operador Portuario'),
    ('marketplace.provider.type.insurer',        'insurer',       'Aseguradora'),
    ('marketplace.provider.type.inspection',     'inspection',    'Empresa de Inspección'),
    ('marketplace.provider.type.complementary',  'complementary', 'Proveedor de Servicios Complementarios')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description;

-- ---------------------------------------------------------------------------
-- Company membership role scopes (parametrized)
-- ---------------------------------------------------------------------------
INSERT INTO odoo_ref.ir_config_parameter (key, value, description)
VALUES
    ('marketplace.membership.scope.admin',         'admin',         'Administrador de la empresa'),
    ('marketplace.membership.scope.operator',      'operator',      'Operador / Gestión de expedientes'),
    ('marketplace.membership.scope.approver',      'approver',      'Aprobador comercial'),
    ('marketplace.membership.scope.financial',     'financial',     'Usuario financiero'),
    ('marketplace.membership.scope.viewer',        'viewer',        'Solo consulta'),
    ('marketplace.membership.scope.customs_agent', 'customs_agent', 'Agente aduanal asignado a la empresa'),
    ('marketplace.membership.scope.driver',        'driver',        'Conductor'),
    ('marketplace.membership.scope.dispatcher',    'dispatcher',    'Despachador')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description;

-- ---------------------------------------------------------------------------
-- Company membership status (parametrized)
-- ---------------------------------------------------------------------------
INSERT INTO odoo_ref.ir_config_parameter (key, value, description)
VALUES
    ('marketplace.membership.status.pending',   'pending',   'Membresía pendiente de aprobación'),
    ('marketplace.membership.status.active',    'active',    'Membresía activa'),
    ('marketplace.membership.status.suspended', 'suspended', 'Membresía suspendida'),
    ('marketplace.membership.status.removed',   'removed',   'Membresía eliminada')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description;

-- ---------------------------------------------------------------------------
-- Domain events registry for Phase 1
-- ---------------------------------------------------------------------------
INSERT INTO odoo_ref.ir_config_parameter (key, value, description)
VALUES
    ('marketplace.event.company.created',           'company.created',           'Empresa creada'),
    ('marketplace.event.company.verified',          'company.verified',          'Empresa verificada'),
    ('marketplace.event.company.suspended',         'company.suspended',         'Empresa suspendida'),
    ('marketplace.event.membership.added',          'membership.added',          'Usuario vinculado a empresa'),
    ('marketplace.event.membership.removed',        'membership.removed',        'Usuario desvinculado de empresa'),
    ('marketplace.event.provider.registered',       'provider.registered',       'Proveedor registrado'),
    ('marketplace.event.provider.verified',         'provider.verified',         'Proveedor verificado'),
    ('marketplace.event.provider.rejected',         'provider.rejected',         'Proveedor rechazado'),
    ('marketplace.event.provider.suspended',        'provider.suspended',        'Proveedor suspendido'),
    ('marketplace.event.provider.profile_updated',  'provider.profile_updated',  'Perfil de proveedor actualizado')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description;

-- ---------------------------------------------------------------------------
-- Provider verification configuration
-- ---------------------------------------------------------------------------
INSERT INTO odoo_ref.ir_config_parameter (key, value, description)
VALUES
    ('marketplace.provider.verification.required_docs',
     '["rif","constitucion","registro_mercantil","referencia_bancaria"]',
     'Documentos requeridos para verificación de proveedor (JSON array)'),
    ('marketplace.provider.verification.auto_approve',
     'false',
     'Si TRUE, proveedores se auto-aprueban sin revisión manual'),
    ('marketplace.invitation.expiry_hours',
     '72',
     'Horas de vigencia de una invitación de empresa')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description;
