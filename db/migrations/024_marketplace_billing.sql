-- 024_marketplace_billing.sql

-- Referencias de Facturas de Odoo
CREATE TABLE IF NOT EXISTS marketplace.marketplace_invoice_reference (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id) ON DELETE CASCADE,
    export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id) ON DELETE CASCADE,
    odoo_account_move_id BIGINT NOT NULL, -- ID of account.move in Odoo
    invoice_number VARCHAR(64), -- e.g. INV/2023/0001
    status VARCHAR(32) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'posted', 'cancel')),
    payment_state VARCHAR(32) NOT NULL DEFAULT 'not_paid'
        CHECK (payment_state IN ('not_paid', 'in_payment', 'paid', 'partial', 'reversed')),
    amount_total DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    amount_residual DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT billing_inv_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT + (export_operation_id IS NOT NULL)::INT = 1)
);

-- Referencias de Pagos de Odoo
CREATE TABLE IF NOT EXISTS marketplace.marketplace_payment_reference (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    invoice_reference_id BIGINT NOT NULL REFERENCES marketplace.marketplace_invoice_reference(id) ON DELETE CASCADE,
    odoo_account_payment_id BIGINT NOT NULL, -- ID of account.payment in Odoo
    amount DECIMAL(15,2) NOT NULL,
    payment_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
