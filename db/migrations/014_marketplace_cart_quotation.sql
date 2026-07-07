-- 014_marketplace_cart_quotation.sql

-- Carrito Logístico (Preventa)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_logistics_cart (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    client_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    status VARCHAR(32) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'converted_to_rfq', 'abandoned')),
    notes TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_logistics_cart_line (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cart_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_cart(id) ON DELETE CASCADE,
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id),
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    quantity NUMERIC(18,4) NOT NULL DEFAULT 1,
    expected_date TIMESTAMPTZ,
    special_requirements TEXT
);

-- Cotización y RFQ
CREATE TABLE IF NOT EXISTS marketplace.marketplace_quotation (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    cart_id BIGINT REFERENCES marketplace.marketplace_logistics_cart(id),
    client_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    reference_number VARCHAR(64) UNIQUE,
    status VARCHAR(32) NOT NULL DEFAULT 'rfq'
        CHECK (status IN ('rfq', 'quoted', 'accepted', 'rejected', 'expired')),
    currency_code CHAR(3) NOT NULL DEFAULT 'USD',
    total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
    valid_until TIMESTAMPTZ,
    client_notes TEXT,
    provider_notes TEXT
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_quotation_line (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    quotation_id BIGINT NOT NULL REFERENCES marketplace.marketplace_quotation(id) ON DELETE CASCADE,
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id),
    quantity NUMERIC(18,4) NOT NULL DEFAULT 1,
    unit_price NUMERIC(18,2) NOT NULL DEFAULT 0,
    subtotal NUMERIC(18,2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
    total NUMERIC(18,2) NOT NULL DEFAULT 0,
    expected_date TIMESTAMPTZ,
    provider_sla_notes TEXT
);
