-- 026_expand_schema.sql
-- Expande el schema existente con tablas y columnas que el dominio de negocio necesita
-- y que no estaban en las migraciones 001-025. Usa IF NOT EXISTS en todo para ser idempotente.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Expandir marketplace_import_operation
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE marketplace.marketplace_import_operation
  ADD COLUMN IF NOT EXISTS client_partner_id BIGINT,
  ADD COLUMN IF NOT EXISTS customs_agent_provider_id BIGINT,
  ADD COLUMN IF NOT EXISTS agd_provider_id BIGINT,
  ADD COLUMN IF NOT EXISTS shipping_line_provider_id BIGINT,
  ADD COLUMN IF NOT EXISTS manifest_reference_id BIGINT,
  ADD COLUMN IF NOT EXISTS bl_reference_id BIGINT,
  ADD COLUMN IF NOT EXISTS operation_number VARCHAR(64),
  ADD COLUMN IF NOT EXISTS port_of_loading VARCHAR(128),
  ADD COLUMN IF NOT EXISTS port_of_discharge VARCHAR(128),
  ADD COLUMN IF NOT EXISTS eta TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cargo_details JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS sidunea_state VARCHAR(64),
  ADD COLUMN IF NOT EXISTS hs_code_id BIGINT,
  ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;

-- Backfill client_partner_id = client_id para datos existentes
UPDATE marketplace.marketplace_import_operation
SET client_partner_id = client_id
WHERE client_partner_id IS NULL AND client_id IS NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'marketplace'
      AND tablename = 'marketplace_import_operation'
      AND indexname = 'uidx_import_op_number'
  ) THEN
    CREATE UNIQUE INDEX uidx_import_op_number
      ON marketplace.marketplace_import_operation(operation_number)
      WHERE operation_number IS NOT NULL;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Expandir marketplace_export_operation
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE marketplace.marketplace_export_operation
  ADD COLUMN IF NOT EXISTS client_partner_id BIGINT,
  ADD COLUMN IF NOT EXISTS customs_agent_provider_id BIGINT,
  ADD COLUMN IF NOT EXISTS agd_provider_id BIGINT,
  ADD COLUMN IF NOT EXISTS shipping_line_provider_id BIGINT,
  ADD COLUMN IF NOT EXISTS booking_number VARCHAR(128),
  ADD COLUMN IF NOT EXISTS operation_number VARCHAR(64),
  ADD COLUMN IF NOT EXISTS port_of_loading VARCHAR(128),
  ADD COLUMN IF NOT EXISTS port_of_destination VARCHAR(128),
  ADD COLUMN IF NOT EXISTS etd TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cargo_details JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS sidunea_state VARCHAR(64),
  ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;

UPDATE marketplace.marketplace_export_operation
SET client_partner_id = client_id
WHERE client_partner_id IS NULL AND client_id IS NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'marketplace'
      AND tablename = 'marketplace_export_operation'
      AND indexname = 'uidx_export_op_number'
  ) THEN
    CREATE UNIQUE INDEX uidx_export_op_number
      ON marketplace.marketplace_export_operation(operation_number)
      WHERE operation_number IS NOT NULL;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Expandir marketplace_document_checklist con campos de validación
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE marketplace.marketplace_document_checklist
  ADD COLUMN IF NOT EXISTS validation_state VARCHAR(24) NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS validated_by     BIGINT REFERENCES odoo_ref.res_users(id),
  ADD COLUMN IF NOT EXISTS validated_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS remarks          TEXT;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Expandir marketplace_customs_document con metadatos documentales
-- ─────────────────────────────────────────────────────────────────────────────
-- reference_number ya existe en migración 017; sólo añadimos columnas nuevas
ALTER TABLE marketplace.marketplace_customs_document
  ADD COLUMN IF NOT EXISTS document_date    DATE,
  ADD COLUMN IF NOT EXISTS issued_by        VARCHAR(255),
  ADD COLUMN IF NOT EXISTS version_no       INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS doc_metadata     JSONB NOT NULL DEFAULT '{}'::JSONB;

-- attachment_id puede ser nulo si aún no se sube el archivo
DO $$ BEGIN
  ALTER TABLE marketplace.marketplace_customs_document
    ALTER COLUMN attachment_id DROP NOT NULL;
EXCEPTION WHEN others THEN NULL;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Expandir marketplace_reception_act para flujo WMS completo
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  ALTER TABLE marketplace.marketplace_reception_act
    ALTER COLUMN import_operation_id DROP NOT NULL;
EXCEPTION WHEN others THEN NULL;
END $$;

ALTER TABLE marketplace.marketplace_reception_act
  ADD COLUMN IF NOT EXISTS export_operation_id   BIGINT REFERENCES marketplace.marketplace_export_operation(id),
  ADD COLUMN IF NOT EXISTS agd_profile_id        BIGINT,
  ADD COLUMN IF NOT EXISTS carrier_provider_id   BIGINT,
  ADD COLUMN IF NOT EXISTS seal_number           VARCHAR(128),
  ADD COLUMN IF NOT EXISTS seal_status           VARCHAR(32),
  ADD COLUMN IF NOT EXISTS declared_packages     INTEGER,
  ADD COLUMN IF NOT EXISTS received_packages     INTEGER,
  ADD COLUMN IF NOT EXISTS received_weight_kg    NUMERIC(14,3),
  ADD COLUMN IF NOT EXISTS condition_status      VARCHAR(32),
  ADD COLUMN IF NOT EXISTS initial_location_id   BIGINT,
  ADD COLUMN IF NOT EXISTS responsible_user_id   BIGINT,
  ADD COLUMN IF NOT EXISTS received_at           TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS bl_reference_id       BIGINT,
  ADD COLUMN IF NOT EXISTS container_reference_id BIGINT,
  ADD COLUMN IF NOT EXISTS active                BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS created_by            BIGINT,
  ADD COLUMN IF NOT EXISTS updated_by            BIGINT,
  ADD COLUMN IF NOT EXISTS deleted_at            TIMESTAMPTZ;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Expediente Maestro (FUR / Logistics Case)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace.marketplace_logistics_cases (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fur_code                  VARCHAR(64) NOT NULL UNIQUE,
    operation_type            VARCHAR(16) NOT NULL
                              CHECK (operation_type IN ('import', 'export', 'transit')),
    status                    VARCHAR(32) NOT NULL DEFAULT 'open',
    active                    BOOLEAN NOT NULL DEFAULT TRUE,
    client_partner_id         BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    owner_user_id             BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),
    customs_agent_partner_id  BIGINT REFERENCES odoo_ref.res_partner(id),
    agd_provider_id           BIGINT REFERENCES marketplace.marketplace_provider(id),
    transporter_provider_id   BIGINT REFERENCES marketplace.marketplace_provider(id),
    shipping_line_provider_id BIGINT REFERENCES marketplace.marketplace_provider(id),
    port_of_loading           VARCHAR(128),
    port_of_discharge         VARCHAR(128),
    incoterm                  VARCHAR(16),
    eta                       TIMESTAMPTZ,
    etd                       TIMESTAMPTZ,
    cargo_details             JSONB NOT NULL DEFAULT '{}'::JSONB,
    import_operation_id       BIGINT REFERENCES marketplace.marketplace_import_operation(id),
    export_operation_id       BIGINT REFERENCES marketplace.marketplace_export_operation(id),
    sidunea_state             VARCHAR(64),
    notes                     TEXT,
    closed_at                 TIMESTAMPTZ,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at                TIMESTAMPTZ
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Timeline de Eventos del Expediente
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace.marketplace_case_timeline_events (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id       BIGINT NOT NULL
                  REFERENCES marketplace.marketplace_logistics_cases(id) ON DELETE CASCADE,
    event_type    VARCHAR(64) NOT NULL,
    title         VARCHAR(255) NOT NULL,
    description   TEXT,
    actor_user_id BIGINT REFERENCES odoo_ref.res_users(id),
    actor_name    VARCHAR(255),
    module        VARCHAR(64),
    entity_id     BIGINT,
    metadata      JSONB NOT NULL DEFAULT '{}'::JSONB,
    visibility    VARCHAR(32) NOT NULL DEFAULT 'all',
    occurred_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. Semáforo del Expediente
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace.marketplace_case_semaphores (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id           BIGINT NOT NULL UNIQUE
                      REFERENCES marketplace.marketplace_logistics_cases(id) ON DELETE CASCADE,
    status            VARCHAR(16) NOT NULL DEFAULT 'grey'
                      CHECK (status IN ('green', 'yellow', 'red', 'grey')),
    reasons           JSONB NOT NULL DEFAULT '[]'::JSONB,
    recommendations   JSONB NOT NULL DEFAULT '[]'::JSONB,
    gate_out_ready    BOOLEAN NOT NULL DEFAULT FALSE,
    last_audit_run_id BIGINT,
    evaluated_by      BIGINT REFERENCES odoo_ref.res_users(id),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. Soft-Locks
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace.marketplace_soft_locks (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id               BIGINT NOT NULL
                          REFERENCES marketplace.marketplace_logistics_cases(id) ON DELETE CASCADE,
    status                VARCHAR(32) NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'released', 'escalated')),
    severity              VARCHAR(16) CHECK (severity IN ('info', 'warning', 'critical')),
    source_module         VARCHAR(64),
    source_entity_id      BIGINT,
    reason                TEXT,
    created_by            BIGINT,
    release_requested_at  TIMESTAMPTZ,
    release_requested_by  BIGINT,
    release_justification TEXT,
    resolved_at           TIMESTAMPTZ,
    resolved_by           BIGINT,
    resolution_notes      TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. Reglas de comisión
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace.marketplace_commission_rule (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code                VARCHAR(64) NOT NULL UNIQUE,
    name                VARCHAR(128) NOT NULL,
    description         TEXT,
    calculation_type    VARCHAR(32) NOT NULL DEFAULT 'percentage'
                        CHECK (calculation_type IN ('percentage', 'fixed', 'tier')),
    percentage          NUMERIC(5,2),
    fixed_amount        NUMERIC(15,2),
    tier_config         JSONB NOT NULL DEFAULT '[]'::JSONB,
    service_category_id BIGINT REFERENCES marketplace.marketplace_service_category(id),
    priority            INTEGER NOT NULL DEFAULT 0,
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 11. Líneas de comisión
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace.marketplace_commission_line (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    commission_rule_id  BIGINT NOT NULL
                        REFERENCES marketplace.marketplace_commission_rule(id),
    order_line_id       BIGINT NOT NULL
                        REFERENCES marketplace.marketplace_logistics_order_line(id),
    base_amount         NUMERIC(15,2) NOT NULL,
    commission_amount   NUMERIC(15,2) NOT NULL,
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    state               VARCHAR(32) NOT NULL DEFAULT 'pending'
                        CHECK (state IN ('pending', 'confirmed', 'paid', 'cancelled')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 12. Scale Tickets (Romana / Pesaje digital)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace.marketplace_scale_tickets (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_number     VARCHAR(64) NOT NULL UNIQUE,
    case_id           BIGINT REFERENCES marketplace.marketplace_logistics_cases(id),
    reception_id      BIGINT REFERENCES marketplace.marketplace_reception_act(id),
    vehicle_id        BIGINT REFERENCES marketplace.marketplace_vehicle(id),
    gross_weight_kg   NUMERIC(12,3) NOT NULL,
    tare_kg           NUMERIC(12,3) NOT NULL,
    net_weight_kg     NUMERIC(12,3) NOT NULL,
    declared_weight_kg NUMERIC(12,3),
    difference_pct    NUMERIC(6,3),
    tolerance_pct     NUMERIC(5,2) NOT NULL DEFAULT 5.0,
    tolerance_exceeded BOOLEAN NOT NULL DEFAULT FALSE,
    scale_operator_id BIGINT REFERENCES odoo_ref.res_users(id),
    notes             TEXT,
    evidence_file_id  BIGINT,
    weighed_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 13. Expandir marketplace_agd_zone con campos del diseño WMS
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE marketplace.marketplace_agd_zone
  ADD COLUMN IF NOT EXISTS agd_profile_id          BIGINT,
  ADD COLUMN IF NOT EXISTS capacity_value          NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS capacity_uom            VARCHAR(16),
  ADD COLUMN IF NOT EXISTS operational_restrictions JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS created_by              BIGINT,
  ADD COLUMN IF NOT EXISTS updated_by              BIGINT,
  ADD COLUMN IF NOT EXISTS created_at              TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS updated_at              TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS deleted_at              TIMESTAMPTZ;

UPDATE marketplace.marketplace_agd_zone
SET agd_profile_id = provider_id
WHERE agd_profile_id IS NULL AND provider_id IS NOT NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- 14. Expandir marketplace_agd_location con campos del diseño WMS
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE marketplace.marketplace_agd_location
  ADD COLUMN IF NOT EXISTS parent_id    BIGINT REFERENCES marketplace.marketplace_agd_location(id),
  ADD COLUMN IF NOT EXISTS barcode      VARCHAR(128),
  ADD COLUMN IF NOT EXISTS capacity_value NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS capacity_uom VARCHAR(16),
  ADD COLUMN IF NOT EXISTS occupied     BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS created_by   BIGINT,
  ADD COLUMN IF NOT EXISTS updated_by   BIGINT,
  ADD COLUMN IF NOT EXISTS created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS updated_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS deleted_at   TIMESTAMPTZ;

UPDATE marketplace.marketplace_agd_location
SET parent_id = parent_location_id
WHERE parent_id IS NULL AND parent_location_id IS NOT NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- 15. Expandir marketplace_agd_inventory con campos del diseño enriquecido
-- ─────────────────────────────────────────────────────────────────────────────
DO $$ BEGIN
  ALTER TABLE marketplace.marketplace_agd_inventory
    ALTER COLUMN provider_id DROP NOT NULL;
EXCEPTION WHEN others THEN NULL;
END $$;

ALTER TABLE marketplace.marketplace_agd_inventory
  ADD COLUMN IF NOT EXISTS export_operation_id    BIGINT REFERENCES marketplace.marketplace_export_operation(id),
  ADD COLUMN IF NOT EXISTS bl_reference_id        BIGINT,
  ADD COLUMN IF NOT EXISTS container_reference_id BIGINT,
  ADD COLUMN IF NOT EXISTS consignee_partner_id   BIGINT,
  ADD COLUMN IF NOT EXISTS customs_regime         VARCHAR(32),
  ADD COLUMN IF NOT EXISTS inventory_status       VARCHAR(32) NOT NULL DEFAULT 'stored',
  ADD COLUMN IF NOT EXISTS package_quantity       NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS gross_weight_kg        NUMERIC(12,3),
  ADD COLUMN IF NOT EXISTS volume_m3              NUMERIC(10,3),
  ADD COLUMN IF NOT EXISTS entry_at               TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS exit_at                TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS hold_reason            TEXT,
  ADD COLUMN IF NOT EXISTS attributes             JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS created_by             BIGINT,
  ADD COLUMN IF NOT EXISTS updated_by             BIGINT,
  ADD COLUMN IF NOT EXISTS deleted_at             TIMESTAMPTZ;

-- ─────────────────────────────────────────────────────────────────────────────
-- 16. Expandir marketplace_document_checklist — document_type_code alias
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE marketplace.marketplace_document_checklist
  ADD COLUMN IF NOT EXISTS document_type_code VARCHAR(64),
  ADD COLUMN IF NOT EXISTS mandatory          BOOLEAN NOT NULL DEFAULT FALSE;

-- Backfill aliases
UPDATE marketplace.marketplace_document_checklist
SET document_type_code = document_type,
    mandatory = is_required
WHERE document_type_code IS NULL;
