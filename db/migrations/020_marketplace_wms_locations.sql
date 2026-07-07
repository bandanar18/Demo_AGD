-- 020_marketplace_wms_locations.sql

-- Zonas del Almacén General de Depósito
CREATE TABLE IF NOT EXISTS marketplace.marketplace_agd_zone (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    code VARCHAR(32) NOT NULL,
    name VARCHAR(128) NOT NULL,
    zone_type VARCHAR(64) NOT NULL
        CHECK (zone_type IN ('yard', 'warehouse', 'cold', 'hazardous', 'dock', 'staging')),
    description TEXT,
    UNIQUE (provider_id, code)
);

-- Ubicaciones Físicas (Patio, Bloque, Rack, Nivel, Posición)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_agd_location (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    zone_id BIGINT NOT NULL REFERENCES marketplace.marketplace_agd_zone(id),
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    parent_location_id BIGINT REFERENCES marketplace.marketplace_agd_location(id),
    location_type VARCHAR(64) NOT NULL
        CHECK (location_type IN ('block', 'rack', 'level', 'position', 'floor')),
    max_weight_kg NUMERIC(10,2),
    max_volume_m3 NUMERIC(10,2),
    is_empty BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (zone_id, code)
);
