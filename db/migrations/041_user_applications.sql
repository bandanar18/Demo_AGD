-- 041_user_applications.sql
-- Solicitudes institucionales de habilitación de usuarios por perfil.

BEGIN;

CREATE TABLE IF NOT EXISTS marketplace.marketplace_profile_requirement (
  id BIGSERIAL PRIMARY KEY,
  uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  profile_key VARCHAR(64) NOT NULL,
  document_type VARCHAR(128) NOT NULL,
  label VARCHAR(255) NOT NULL,
  required BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(profile_key, document_type)
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_user_application (
  id BIGSERIAL PRIMARY KEY,
  uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  applicant_user_id BIGINT REFERENCES odoo_ref.res_users(id),
  applicant_partner_id BIGINT REFERENCES odoo_ref.res_partner(id),
  company_name VARCHAR(255) NOT NULL,
  rif VARCHAR(64),
  requested_profile VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'draft',
  contact_email VARCHAR(255),
  contact_phone VARCHAR(64),
  notes TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by BIGINT REFERENCES odoo_ref.res_users(id),
  review_notes TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (status IN ('draft', 'submitted', 'under_review', 'needs_correction', 'approved', 'rejected', 'blocked_initial', 'active', 'suspended'))
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_user_application_document (
  id BIGSERIAL PRIMARY KEY,
  uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  application_id BIGINT NOT NULL REFERENCES marketplace.marketplace_user_application(id) ON DELETE CASCADE,
  document_type VARCHAR(128) NOT NULL,
  label VARCHAR(255) NOT NULL,
  original_name VARCHAR(512),
  stored_path TEXT,
  mime_type VARCHAR(128),
  file_size INTEGER DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'uploaded',
  review_notes TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by BIGINT REFERENCES odoo_ref.res_users(id),
  CHECK (status IN ('uploaded', 'approved', 'rejected', 'needs_correction'))
);

CREATE INDEX IF NOT EXISTS idx_user_application_status ON marketplace.marketplace_user_application(status);
CREATE INDEX IF NOT EXISTS idx_user_application_profile ON marketplace.marketplace_user_application(requested_profile);
CREATE INDEX IF NOT EXISTS idx_user_application_partner ON marketplace.marketplace_user_application(applicant_partner_id);
CREATE INDEX IF NOT EXISTS idx_user_application_doc_app ON marketplace.marketplace_user_application_document(application_id);

INSERT INTO marketplace.marketplace_profile_requirement (profile_key, document_type, label, required, sort_order)
VALUES
  ('importer_exporter', 'rif', 'RIF', true, 10),
  ('importer_exporter', 'commercial_registry', 'Registro Mercantil', true, 20),
  ('importer_exporter', 'legal_representative', 'Documento del representante legal', true, 30),
  ('customs_agent', 'rif', 'RIF', true, 10),
  ('customs_agent', 'seniat_license', 'Habilitación SENIAT vigente', true, 20),
  ('customs_agent', 'agency_registry', 'Registro de agencia aduanal', true, 30),
  ('carrier', 'rif', 'RIF', true, 10),
  ('carrier', 'transport_permit', 'Permiso de transporte', true, 20),
  ('carrier', 'insurance_policy', 'Póliza vigente', true, 30),
  ('agd_operator', 'rif', 'RIF', true, 10),
  ('agd_operator', 'agd_authorization', 'Habilitación AGD', true, 20),
  ('port_operator', 'rif', 'RIF', true, 10),
  ('port_operator', 'port_authorization', 'Autorización portuaria / Bolipuertos', true, 20),
  ('authorized_consultant', 'authorization_letter', 'Carta de autorización', true, 10),
  ('legal_representative', 'identity_document', 'Documento de identidad', true, 10),
  ('legal_representative', 'power_of_attorney', 'Poder o autorización', true, 20)
ON CONFLICT (profile_key, document_type) DO UPDATE
SET label = EXCLUDED.label,
    required = EXCLUDED.required,
    sort_order = EXCLUDED.sort_order,
    updated_at = NOW();

COMMIT;
