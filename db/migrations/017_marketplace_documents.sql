-- 017_marketplace_documents.sql

-- Tabla referencial estilo Odoo para Archivos Físicos
CREATE TABLE IF NOT EXISTS odoo_ref.ir_attachment (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    res_model VARCHAR(128),
    res_id BIGINT,
    company_id BIGINT REFERENCES odoo_ref.res_partner(id),
    type VARCHAR(32) NOT NULL DEFAULT 'url'
        CHECK (type IN ('url', 'binary')),
    url VARCHAR(1024),
    file_size INTEGER,
    checksum VARCHAR(64),
    mimetype VARCHAR(128),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Documento Aduanero / Referencial del Marketplace
CREATE TABLE IF NOT EXISTS marketplace.marketplace_customs_document (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id) ON DELETE CASCADE,
    export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id) ON DELETE CASCADE,
    document_type VARCHAR(64) NOT NULL,
    reference_number VARCHAR(128),
    attachment_id BIGINT REFERENCES odoo_ref.ir_attachment(id),
    status VARCHAR(32) NOT NULL DEFAULT 'missing'
        CHECK (status IN ('missing', 'uploaded', 'under_review', 'approved', 'rejected')),
    is_official BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT customs_doc_not_official CHECK (is_official = FALSE),
    CONSTRAINT doc_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT + (export_operation_id IS NOT NULL)::INT = 1)
);

-- Checklist Documental Requerido
CREATE TABLE IF NOT EXISTS marketplace.marketplace_document_checklist (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id) ON DELETE CASCADE,
    export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id) ON DELETE CASCADE,
    document_type VARCHAR(64) NOT NULL,
    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    customs_document_id BIGINT REFERENCES marketplace.marketplace_customs_document(id),
    CONSTRAINT checklist_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT + (export_operation_id IS NOT NULL)::INT = 1)
);

-- Historial de Revisiones Documentales
CREATE TABLE IF NOT EXISTS marketplace.marketplace_document_validation (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customs_document_id BIGINT NOT NULL REFERENCES marketplace.marketplace_customs_document(id) ON DELETE CASCADE,
    validator_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),
    action VARCHAR(32) NOT NULL
        CHECK (action IN ('approved', 'rejected')),
    validated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- Observaciones o Rechazos de Documentos
CREATE TABLE IF NOT EXISTS marketplace.marketplace_document_observation (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customs_document_id BIGINT NOT NULL REFERENCES marketplace.marketplace_customs_document(id) ON DELETE CASCADE,
    author_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),
    observation TEXT NOT NULL,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ
);
