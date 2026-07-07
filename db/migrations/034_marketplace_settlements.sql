-- 034_marketplace_settlements.sql
-- Liquidaciones periódicas entre AGD y cada proveedor/transportista

CREATE TABLE IF NOT EXISTS marketplace.marketplace_settlement (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    settlement_number VARCHAR(64) NOT NULL UNIQUE,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_revenue DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_commissions DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_adjustments DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_net DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    status VARCHAR(32) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'submitted', 'approved', 'paid', 'cancelled')),
    notes TEXT,
    created_by BIGINT REFERENCES odoo_ref.res_users(id),
    approved_by BIGINT REFERENCES odoo_ref.res_users(id),
    approved_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT settlement_period_valid CHECK (period_end >= period_start)
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_settlement_line (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    settlement_id BIGINT NOT NULL REFERENCES marketplace.marketplace_settlement(id) ON DELETE CASCADE,
    description VARCHAR(255) NOT NULL,
    line_type VARCHAR(32) NOT NULL DEFAULT 'service'
        CHECK (line_type IN ('service', 'commission', 'adjustment', 'deduction', 'tax')),
    quantity DECIMAL(10,3) NOT NULL DEFAULT 1.000,
    unit_price DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    reference_id BIGINT,
    reference_type VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_settlement_provider ON marketplace.marketplace_settlement(provider_id);
CREATE INDEX IF NOT EXISTS idx_settlement_status ON marketplace.marketplace_settlement(status);
CREATE INDEX IF NOT EXISTS idx_settlement_period ON marketplace.marketplace_settlement(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_settlement_line_settlement ON marketplace.marketplace_settlement_line(settlement_id);
