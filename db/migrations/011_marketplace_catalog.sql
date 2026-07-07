-- 011_marketplace_catalog.sql
-- Tablas del catálogo propio del marketplace (servicios logísticos)

BEGIN;

-- 1. Categorías de servicio propias del Marketplace
CREATE TABLE IF NOT EXISTS marketplace.marketplace_service_category (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    parent_id BIGINT REFERENCES marketplace.marketplace_service_category(id),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    code VARCHAR(64),
    sort_order INT NOT NULL DEFAULT 0,
    description TEXT,
    icon VARCHAR(128)
);

-- 2. Servicios logísticos (ofrecidos por proveedores)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_logistics_service (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    category_id BIGINT NOT NULL REFERENCES marketplace.marketplace_service_category(id),
    odoo_product_tmpl_id BIGINT REFERENCES odoo_ref.product_template(id),
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    service_scope JSONB NOT NULL DEFAULT '{}'::JSONB,
    sla_minutes INTEGER,
    requires_sidunea_reference BOOLEAN NOT NULL DEFAULT FALSE,
    requires_documents BOOLEAN NOT NULL DEFAULT FALSE,
    published BOOLEAN NOT NULL DEFAULT FALSE
);

-- 3. Requisitos del servicio (documentos, certificaciones previas requeridas)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_service_requirement (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id) ON DELETE CASCADE,
    requirement_type VARCHAR(32) NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    validation_rule JSONB NOT NULL DEFAULT '{}'::JSONB,
    sort_order INT NOT NULL DEFAULT 0
);

-- 4. Tarifas del servicio
CREATE TABLE IF NOT EXISTS marketplace.marketplace_service_rate (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id) ON DELETE CASCADE,
    pricelist_id BIGINT,
    uom_id BIGINT REFERENCES odoo_ref.uom_uom(id),
    currency_code CHAR(3) NOT NULL DEFAULT 'USD',
    price NUMERIC(18,4) NOT NULL DEFAULT 0,
    min_quantity NUMERIC(18,4) NOT NULL DEFAULT 0,
    valid_from DATE,
    valid_to DATE,
    rate_conditions JSONB NOT NULL DEFAULT '{}'::JSONB
);

COMMIT;
