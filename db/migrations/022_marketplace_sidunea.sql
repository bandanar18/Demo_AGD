-- 022_marketplace_sidunea.sql

-- Referencia SIDUNEA (No Oficial)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_sidunea_reference (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id) ON DELETE CASCADE,
    export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id) ON DELETE CASCADE,
    reference_type VARCHAR(32) NOT NULL
        CHECK (reference_type IN ('manifest', 'bl', 'dva', 'dua', 'channel', 'assessment', 'payment', 'release', 'exit_pass', 'closure')),
    reference_number VARCHAR(128),
    status_code VARCHAR(64) NOT NULL DEFAULT 'draft',
    source_description VARCHAR(255) NOT NULL DEFAULT 'Registro manual o evidencia documental',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    recorded_by BIGINT REFERENCES odoo_ref.res_users(id),
    evidence_attachment_id BIGINT REFERENCES odoo_ref.ir_attachment(id),
    payload JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_official BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT sidunea_reference_not_official CHECK (is_official = FALSE),
    CONSTRAINT sidunea_ref_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT + (export_operation_id IS NOT NULL)::INT = 1)
);

-- Historial de estados SIDUNEA
CREATE TABLE IF NOT EXISTS marketplace.marketplace_sidunea_status_log (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sidunea_reference_id BIGINT NOT NULL REFERENCES marketplace.marketplace_sidunea_reference(id) ON DELETE CASCADE,
    previous_status_code VARCHAR(64),
    new_status_code VARCHAR(64) NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    operator_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),
    notes TEXT
);

-- Buques y Viajes (Opcional simplificado para MVP)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_vessel (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    imo_number VARCHAR(32) UNIQUE,
    name VARCHAR(128) NOT NULL,
    flag_country CHAR(2)
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_voyage (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vessel_id BIGINT NOT NULL REFERENCES marketplace.marketplace_vessel(id),
    voyage_number VARCHAR(64) NOT NULL,
    estimated_arrival DATE,
    estimated_departure DATE
);
