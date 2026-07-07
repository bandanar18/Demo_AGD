-- 042_master_documents.sql
-- Repositorio reusable de documentos maestros por partner, operación y cotización.

BEGIN;

CREATE TABLE IF NOT EXISTS marketplace.marketplace_master_document (
  id BIGSERIAL PRIMARY KEY,
  uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  owner_partner_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
  operation_id BIGINT,
  operation_type VARCHAR(32),
  quotation_id BIGINT REFERENCES marketplace.marketplace_quotation(id),
  document_type VARCHAR(128) NOT NULL,
  document_number VARCHAR(128),
  title VARCHAR(255) NOT NULL,
  original_name VARCHAR(512),
  stored_path TEXT,
  mime_type VARCHAR(128),
  file_size INTEGER DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'uploaded',
  issued_at DATE,
  expires_at DATE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by BIGINT REFERENCES odoo_ref.res_users(id),
  approved_by BIGINT REFERENCES odoo_ref.res_users(id),
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CHECK (status IN ('draft', 'uploaded', 'under_review', 'approved', 'rejected', 'expired', 'superseded'))
);

CREATE INDEX IF NOT EXISTS idx_master_document_owner ON marketplace.marketplace_master_document(owner_partner_id);
CREATE INDEX IF NOT EXISTS idx_master_document_type ON marketplace.marketplace_master_document(document_type);
CREATE INDEX IF NOT EXISTS idx_master_document_status ON marketplace.marketplace_master_document(status);
CREATE INDEX IF NOT EXISTS idx_master_document_quotation ON marketplace.marketplace_master_document(quotation_id);

COMMIT;
