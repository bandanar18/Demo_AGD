-- 036_quotation_documents.sql
-- Documentos subidos por el cliente al solicitar un servicio (flujo "docs primero")

CREATE TABLE IF NOT EXISTS marketplace.quotation_document (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quotation_id  BIGINT NOT NULL
                    REFERENCES marketplace.marketplace_quotation(id) ON DELETE CASCADE,
    doc_type      VARCHAR(64)  NOT NULL,
    doc_label     VARCHAR(128) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_path   TEXT         NOT NULL,
    mime_type     VARCHAR(64)  NOT NULL DEFAULT 'application/octet-stream',
    file_size     BIGINT       NOT NULL DEFAULT 0,
    status        VARCHAR(24)  NOT NULL DEFAULT 'uploaded'
                    CHECK (status IN ('uploaded', 'approved', 'rejected')),
    rejection_reason TEXT,
    uploaded_by   BIGINT REFERENCES odoo_ref.res_users(id),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_quotation_doc_quotation_id
    ON marketplace.quotation_document(quotation_id);
