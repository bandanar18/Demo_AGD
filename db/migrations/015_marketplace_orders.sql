-- 015_marketplace_orders.sql

-- Órdenes Maestras Consolidadas (Cliente)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_logistics_order (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    client_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    reference_number VARCHAR(64) UNIQUE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'confirmed', 'in_progress', 'completed', 'cancelled')),
    currency_code CHAR(3) NOT NULL DEFAULT 'USD',
    total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_logistics_order_line (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    order_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_order(id) ON DELETE CASCADE,
    quotation_line_id BIGINT REFERENCES marketplace.marketplace_quotation_line(id),
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id),
    quantity NUMERIC(18,4) NOT NULL DEFAULT 1,
    unit_price NUMERIC(18,2) NOT NULL DEFAULT 0,
    subtotal NUMERIC(18,2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
    total NUMERIC(18,2) NOT NULL DEFAULT 0
);

-- Subórdenes por Proveedor
CREATE TABLE IF NOT EXISTS marketplace.marketplace_provider_suborder (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    master_order_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_order(id) ON DELETE CASCADE,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    quotation_id BIGINT REFERENCES marketplace.marketplace_quotation(id),
    reference_number VARCHAR(64) UNIQUE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    currency_code CHAR(3) NOT NULL DEFAULT 'USD',
    total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
    provider_notes TEXT
);
