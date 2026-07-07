-- 012_marketplace_seo_search.sql
-- Tablas para SEO, JSON-LD, historial de búsqueda pública y búsquedas guardadas

BEGIN;

-- 1. Landings SEO
CREATE TABLE IF NOT EXISTS marketplace.marketplace_seo_landing (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    slug VARCHAR(255) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    meta_description TEXT,
    keywords VARCHAR(512),
    canonical_url VARCHAR(512),
    content_html TEXT,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. JSON-LD Schemas asociados a servicios o landings
CREATE TABLE IF NOT EXISTS marketplace.marketplace_jsonld_schema (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entity_type VARCHAR(64) NOT NULL
        CHECK (entity_type IN ('service', 'provider', 'landing', 'category')),
    entity_id BIGINT NOT NULL,
    schema_payload JSONB NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_marketplace_jsonld_entity 
    ON marketplace.marketplace_jsonld_schema(entity_type, entity_id);

-- 3. Historial de búsqueda (búsquedas públicas/anónimas o logueadas)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_search_log (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES odoo_ref.res_users(id),
    session_id VARCHAR(128),
    query_string VARCHAR(255) NOT NULL,
    filters_applied JSONB,
    results_count INTEGER NOT NULL DEFAULT 0,
    search_timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Búsquedas guardadas por usuarios logueados
CREATE TABLE IF NOT EXISTS marketplace.marketplace_saved_search (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    user_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    query_string VARCHAR(255),
    filters_applied JSONB NOT NULL DEFAULT '{}'::JSONB,
    alert_frequency VARCHAR(32) NOT NULL DEFAULT 'never'
        CHECK (alert_frequency IN ('never', 'daily', 'weekly')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMIT;
