-- 026_marketplace_commissions.sql

CREATE TABLE IF NOT EXISTS marketplace.marketplace_commission_rule (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    provider_type VARCHAR(40),
    service_category_id BIGINT,
    calculation_type VARCHAR(16) NOT NULL,
    percentage NUMERIC(5, 2),
    fixed_amount NUMERIC(18, 2),
    tier_config JSONB NOT NULL DEFAULT '{}'::JSONB,
    valid_from DATE,
    valid_to DATE,
    priority INT NOT NULL DEFAULT 10
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_commission_line (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    commission_rule_id BIGINT NOT NULL REFERENCES marketplace.marketplace_commission_rule(id),
    order_line_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_order_line(id),
    base_amount NUMERIC(18, 2) NOT NULL,
    commission_amount NUMERIC(18, 2) NOT NULL,
    currency_code CHAR(3) NOT NULL,
    state VARCHAR(24) NOT NULL DEFAULT 'pending'
);
