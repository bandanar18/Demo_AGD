-- 010_odoo_ref_catalog.sql
-- Tablas base del catálogo de Odoo para referencia (unidades, categorías, productos/servicios)

BEGIN;

-- 1. Unidades de medida (Categorías)
CREATE TABLE IF NOT EXISTS odoo_ref.uom_category (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Unidades de medida
CREATE TABLE IF NOT EXISTS odoo_ref.uom_uom (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES odoo_ref.uom_category(id),
    name VARCHAR(255) NOT NULL,
    uom_type VARCHAR(32) NOT NULL DEFAULT 'reference'
        CHECK (uom_type IN ('reference', 'smaller', 'bigger')),
    factor NUMERIC(18,5) NOT NULL DEFAULT 1.00000,
    rounding NUMERIC(18,5) NOT NULL DEFAULT 0.01000,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Categorías de producto
CREATE TABLE IF NOT EXISTS odoo_ref.product_category (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id BIGINT REFERENCES odoo_ref.product_category(id),
    name VARCHAR(255) NOT NULL,
    complete_name VARCHAR(512),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Plantillas de producto/servicio
CREATE TABLE IF NOT EXISTS odoo_ref.product_template (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id BIGINT REFERENCES odoo_ref.product_category(id),
    uom_id BIGINT REFERENCES odoo_ref.uom_uom(id),
    name VARCHAR(255) NOT NULL,
    default_code VARCHAR(64),
    description TEXT,
    detailed_type VARCHAR(32) NOT NULL DEFAULT 'service'
        CHECK (detailed_type IN ('service','consu','product')),
    list_price NUMERIC(18,2) NOT NULL DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'USD',
    sale_ok BOOLEAN NOT NULL DEFAULT TRUE,
    purchase_ok BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMIT;
