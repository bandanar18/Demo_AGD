-- ============================================================================
-- Migración 003: Control de acceso estilo Odoo (ir_model_access, ir_rule,
--                ir_config_parameter)
-- Fase 0 — Sprint 00
-- Referencia: BD.md §6.4
--
-- ir_model_access  -> RBAC por modelo (read/write/create/unlink por grupo)
-- ir_rule          -> ABAC mediante domain_filter JSONB
-- ir_config_parameter -> parámetros del sistema (cero hardcoding)
-- ============================================================================

-- ---------- ir_model_access ----------
CREATE TABLE IF NOT EXISTS odoo_ref.ir_model_access (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    group_id BIGINT REFERENCES odoo_ref.res_groups(id),
    perm_read BOOLEAN NOT NULL DEFAULT FALSE,
    perm_write BOOLEAN NOT NULL DEFAULT FALSE,
    perm_create BOOLEAN NOT NULL DEFAULT FALSE,
    perm_unlink BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ir_model_access_model ON odoo_ref.ir_model_access(model_name);
CREATE INDEX IF NOT EXISTS idx_ir_model_access_group ON odoo_ref.ir_model_access(group_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ir_model_access_model_group
    ON odoo_ref.ir_model_access(model_name, COALESCE(group_id, 0))
    WHERE active = TRUE;

COMMENT ON TABLE odoo_ref.ir_model_access IS
    'RBAC estilo Odoo. Define qué grupo puede leer/escribir/crear/eliminar por modelo.';

-- ---------- ir_rule ----------
CREATE TABLE IF NOT EXISTS odoo_ref.ir_rule (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    domain_filter JSONB NOT NULL DEFAULT '{}'::JSONB,
    perm_read BOOLEAN NOT NULL DEFAULT TRUE,
    perm_write BOOLEAN NOT NULL DEFAULT TRUE,
    perm_create BOOLEAN NOT NULL DEFAULT TRUE,
    perm_unlink BOOLEAN NOT NULL DEFAULT TRUE,
    global_rule BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS odoo_ref.ir_rule_groups_rel (
    rule_id BIGINT NOT NULL REFERENCES odoo_ref.ir_rule(id) ON DELETE CASCADE,
    group_id BIGINT NOT NULL REFERENCES odoo_ref.res_groups(id) ON DELETE CASCADE,
    PRIMARY KEY (rule_id, group_id)
);

CREATE INDEX IF NOT EXISTS idx_ir_rule_model ON odoo_ref.ir_rule(model_name);
CREATE INDEX IF NOT EXISTS idx_ir_rule_active ON odoo_ref.ir_rule(active) WHERE active = TRUE;

COMMENT ON TABLE odoo_ref.ir_rule IS
    'ABAC estilo Odoo. domain_filter JSONB se evalúa en runtime para filtrar registros por atributos.';

-- ---------- ir_config_parameter ----------
CREATE TABLE IF NOT EXISTS odoo_ref.ir_config_parameter (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    key VARCHAR(255) NOT NULL UNIQUE,
    value TEXT,
    value_type VARCHAR(24) NOT NULL DEFAULT 'string'
        CHECK (value_type IN ('string','integer','float','boolean','json','date','datetime')),
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE odoo_ref.ir_config_parameter IS
    'Parámetros del sistema. Cero hardcoding: tolerancias, colores de semáforo, límites, etc.';

-- ---------- Feature flags (propio, no en Odoo estándar) ----------
CREATE TABLE IF NOT EXISTS marketplace.feature_flag (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    key VARCHAR(128) NOT NULL UNIQUE,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT,
    scope JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE marketplace.feature_flag IS
    'Feature flags para activar/desactivar módulos e integraciones sin redeploy.';
