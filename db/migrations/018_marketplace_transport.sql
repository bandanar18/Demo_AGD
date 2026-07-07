-- 018_marketplace_transport.sql

-- Registro de Vehículos de Transporte Terrestre
CREATE TABLE IF NOT EXISTS marketplace.marketplace_vehicle (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    plate_number VARCHAR(32) NOT NULL UNIQUE,
    vehicle_type VARCHAR(64) NOT NULL
        CHECK (vehicle_type IN ('truck', 'chassis', 'van', 'light')),
    brand VARCHAR(64),
    model VARCHAR(64),
    year INTEGER,
    max_weight_kg NUMERIC(10,2),
    status VARCHAR(32) NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'in_transit', 'maintenance', 'inactive')),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

-- Registro de Choferes / Conductores
CREATE TABLE IF NOT EXISTS marketplace.marketplace_driver (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    identity_document VARCHAR(32) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    license_number VARCHAR(64),
    license_type VARCHAR(16),
    license_expires_at DATE,
    phone VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'available'
        CHECK (status IN ('available', 'on_trip', 'inactive')),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);
