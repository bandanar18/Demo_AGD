-- Migration 033: PaymentReference table
-- Registra pagos vinculados a facturas/operaciones
-- Run: psql -U agd_user -d agd_sidunea -f db/migrations/033_payment_reference.sql

BEGIN;

DROP TABLE IF EXISTS marketplace.marketplace_payment_reference CASCADE;

CREATE TABLE marketplace.marketplace_payment_reference (
  id                  BIGSERIAL PRIMARY KEY,
  uuid                UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  payment_ref         VARCHAR(40),                                -- Referencia legible: PAG-YYYY-XXXXXXXX
  invoice_id          BIGINT REFERENCES marketplace.marketplace_invoice_reference(id),
  import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id),
  export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id),
  partner_id          BIGINT REFERENCES odoo_ref.res_partner(id),
  payment_method      VARCHAR(50) NOT NULL DEFAULT 'transfer',   -- transfer, card, cash, check, crypto, wallet
  reference_number    VARCHAR(100),                               -- N° transferencia, cheque, etc.
  amount              NUMERIC(15,2) NOT NULL,
  currency            VARCHAR(3) NOT NULL DEFAULT 'USD',
  payment_date        DATE,
  status              VARCHAR(30) NOT NULL DEFAULT 'pending',     -- pending, confirmed, rejected, reversed
  receipt_url         VARCHAR(500),                               -- Comprobante adjunto (opcional)
  notes               TEXT,
  confirmed_by        BIGINT REFERENCES odoo_ref.res_users(id),
  confirmed_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE marketplace.marketplace_payment_reference IS 'Registro de pagos realizados por clientes vinculados a facturas u operaciones';

-- Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_ref_ref ON marketplace.marketplace_payment_reference(payment_ref) WHERE payment_ref IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payment_ref_invoice   ON marketplace.marketplace_payment_reference(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_ref_import_op ON marketplace.marketplace_payment_reference(import_operation_id);
CREATE INDEX IF NOT EXISTS idx_payment_ref_partner   ON marketplace.marketplace_payment_reference(partner_id);
CREATE INDEX IF NOT EXISTS idx_payment_ref_status    ON marketplace.marketplace_payment_reference(status);

COMMIT;
