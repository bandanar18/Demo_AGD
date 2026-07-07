-- 016_marketplace_operations.sql

-- Operación de Importación (Expediente/FUR-CASE)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_import_operation (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    order_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_order(id),
    client_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    customs_agent_id BIGINT REFERENCES marketplace.marketplace_provider(id),
    reference_number VARCHAR(64) UNIQUE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'document_review', 'customs_clearance', 'in_transit', 'received_agd', 'completed', 'cancelled')),
    origin_country CHAR(2),
    destination_country CHAR(2),
    expected_arrival_date TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

-- Operación de Exportación (Expediente/FUR-CASE)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_export_operation (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    order_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_order(id),
    client_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    customs_agent_id BIGINT REFERENCES marketplace.marketplace_provider(id),
    reference_number VARCHAR(64) UNIQUE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'document_review', 'customs_clearance', 'in_transit', 'shipped', 'completed', 'cancelled')),
    origin_country CHAR(2),
    destination_country CHAR(2),
    expected_departure_date TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

-- Timeline de Eventos (Trazabilidad)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_operation_timeline (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id) ON DELETE CASCADE,
    export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id) ON DELETE CASCADE,
    actor_id BIGINT REFERENCES odoo_ref.res_users(id),
    event_type VARCHAR(64) NOT NULL,
    description TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    CONSTRAINT timeline_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT + (export_operation_id IS NOT NULL)::INT = 1)
);
