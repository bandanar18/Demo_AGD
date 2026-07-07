-- 037_service_doc_specs.sql
-- Tablas para configurar archivos de entrada, estatus y entregables de cada servicio

BEGIN;

-- 1. Documentos que el cliente sube al solicitar el servicio
CREATE TABLE IF NOT EXISTS marketplace.marketplace_service_doc_input (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id) ON DELETE CASCADE,
    type_key VARCHAR(64) NOT NULL,
    label VARCHAR(255) NOT NULL,
    required BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_svc_doc_input_service ON marketplace.marketplace_service_doc_input(service_id);

-- 2. Estatus del proceso documental definidos por el proveedor
CREATE TABLE IF NOT EXISTS marketplace.marketplace_service_doc_status (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id) ON DELETE CASCADE,
    status_key VARCHAR(64) NOT NULL,
    label VARCHAR(255) NOT NULL,
    color VARCHAR(32) NOT NULL DEFAULT 'gray',
    is_final BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_svc_doc_status_service ON marketplace.marketplace_service_doc_status(service_id);

-- 3. Documentos que el agente entrega al cliente al finalizar el servicio
CREATE TABLE IF NOT EXISTS marketplace.marketplace_service_deliverable (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    service_id BIGINT NOT NULL REFERENCES marketplace.marketplace_logistics_service(id) ON DELETE CASCADE,
    label VARCHAR(255) NOT NULL,
    description TEXT,
    sort_order INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_svc_deliverable_service ON marketplace.marketplace_service_deliverable(service_id);

COMMIT;
