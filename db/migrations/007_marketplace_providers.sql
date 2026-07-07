-- =============================================================================
-- Migration 007 — marketplace providers & specialized profiles
-- Phase 1 · Sprints 02-03 · Identidad y Actores
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 7.1 Provider
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketplace.marketplace_provider (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid        UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_by  BIGINT REFERENCES odoo_ref.res_users(id),
    updated_by  BIGINT REFERENCES odoo_ref.res_users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at  TIMESTAMPTZ,

    -- Odoo-style link
    partner_id  BIGINT REFERENCES odoo_ref.res_partner(id),

    -- Provider classification
    provider_type VARCHAR(40) NOT NULL
        CHECK (provider_type IN (
            'agd','carrier','customs_agent','consolidator',
            'shipping_line','port_operator','insurer','inspection','complementary'
        )),

    -- Legal identity
    legal_name  VARCHAR(255) NOT NULL,
    trade_name  VARCHAR(255),
    tax_id      VARCHAR(64),

    -- Public directory
    slug        VARCHAR(255) NOT NULL UNIQUE,

    -- Lifecycle
    status      VARCHAR(24) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','verified','suspended','rejected','inactive')),

    -- Reputation (updated by triggers/service)
    rating_average NUMERIC(3,2) NOT NULL DEFAULT 0
        CHECK (rating_average BETWEEN 0 AND 5),
    rating_count   INTEGER NOT NULL DEFAULT 0,

    -- Flexible payload
    metadata    JSONB NOT NULL DEFAULT '{}'::JSONB
);

CREATE INDEX IF NOT EXISTS idx_mp_provider_status        ON marketplace.marketplace_provider(status);
CREATE INDEX IF NOT EXISTS idx_mp_provider_type          ON marketplace.marketplace_provider(provider_type);
CREATE INDEX IF NOT EXISTS idx_mp_provider_partner       ON marketplace.marketplace_provider(partner_id);
CREATE INDEX IF NOT EXISTS idx_mp_provider_slug          ON marketplace.marketplace_provider(slug);
CREATE INDEX IF NOT EXISTS idx_mp_provider_active_status ON marketplace.marketplace_provider(active, status);

COMMENT ON TABLE marketplace.marketplace_provider IS
'Proveedor del Marketplace AGD. Referencia a res_partner para datos de contacto.';

-- ---------------------------------------------------------------------------
-- 7.2 Provider profile (public-facing)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketplace.marketplace_provider_profile (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid         UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_by   BIGINT REFERENCES odoo_ref.res_users(id),
    updated_by   BIGINT REFERENCES odoo_ref.res_users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    provider_id  BIGINT NOT NULL UNIQUE REFERENCES marketplace.marketplace_provider(id) ON DELETE CASCADE,

    -- Public content
    headline     VARCHAR(255),
    description  TEXT,
    logo_url     VARCHAR(512),
    banner_url   VARCHAR(512),
    coverage_zones   JSONB NOT NULL DEFAULT '[]'::JSONB,
    operating_hours  JSONB NOT NULL DEFAULT '{}'::JSONB,
    certifications   JSONB NOT NULL DEFAULT '[]'::JSONB,
    tags             JSONB NOT NULL DEFAULT '[]'::JSONB,
    published    BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMPTZ
);

COMMENT ON TABLE marketplace.marketplace_provider_profile IS
'Perfil público del proveedor: descripción, logo, cobertura y horarios.';

-- ---------------------------------------------------------------------------
-- 7.3 Provider verification
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketplace.marketplace_provider_verification (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid            UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    provider_id     BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id) ON DELETE CASCADE,
    reviewer_id     BIGINT REFERENCES odoo_ref.res_users(id),

    action          VARCHAR(24) NOT NULL
        CHECK (action IN ('verified','rejected','suspended','reactivated')),
    notes           TEXT,
    evidence        JSONB NOT NULL DEFAULT '[]'::JSONB,  -- list of attachment metadata
    reviewed_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_mp_prov_verif_provider ON marketplace.marketplace_provider_verification(provider_id);

COMMENT ON TABLE marketplace.marketplace_provider_verification IS
'Historial de verificaciones y decisiones sobre el proveedor.';

-- ---------------------------------------------------------------------------
-- 7.4 Specialized profiles
-- ---------------------------------------------------------------------------

-- AGD / Almacén General de Depósito
CREATE TABLE IF NOT EXISTS marketplace.marketplace_agd_profile (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id     BIGINT NOT NULL UNIQUE REFERENCES marketplace.marketplace_provider(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    warehouse_name  VARCHAR(255),
    total_capacity_m3  NUMERIC(14,2),
    available_capacity_m3 NUMERIC(14,2),
    zones           JSONB NOT NULL DEFAULT '[]'::JSONB,       -- zona ids / nombres
    customs_regimes JSONB NOT NULL DEFAULT '[]'::JSONB,       -- regímenes aduaneros soportados
    has_romana      BOOLEAN NOT NULL DEFAULT FALSE,
    has_inspection  BOOLEAN NOT NULL DEFAULT FALSE,
    has_reefer      BOOLEAN NOT NULL DEFAULT FALSE,
    has_dangerous_goods BOOLEAN NOT NULL DEFAULT FALSE,
    coordinates     JSONB NOT NULL DEFAULT '{}'::JSONB,        -- lat/lng
    metadata        JSONB NOT NULL DEFAULT '{}'::JSONB
);

COMMENT ON TABLE marketplace.marketplace_agd_profile IS
'Perfil especializado: Almacén General de Depósito (AGD).';

-- Transportista / Carrier
CREATE TABLE IF NOT EXISTS marketplace.marketplace_carrier_profile (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id     BIGINT NOT NULL UNIQUE REFERENCES marketplace.marketplace_provider(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    fleet_size      INTEGER NOT NULL DEFAULT 0,
    vehicle_types   JSONB NOT NULL DEFAULT '[]'::JSONB,   -- truck, flatbed, container, etc.
    cargo_types     JSONB NOT NULL DEFAULT '[]'::JSONB,   -- dry, reefer, dangerous, etc.
    coverage_zones  JSONB NOT NULL DEFAULT '[]'::JSONB,
    has_gps         BOOLEAN NOT NULL DEFAULT FALSE,
    has_insurance   BOOLEAN NOT NULL DEFAULT FALSE,
    insurance_expiry DATE,
    metadata        JSONB NOT NULL DEFAULT '{}'::JSONB
);

COMMENT ON TABLE marketplace.marketplace_carrier_profile IS
'Perfil especializado: transportista / carrier.';

-- Agente Aduanal
CREATE TABLE IF NOT EXISTS marketplace.marketplace_customs_agent_profile (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id     BIGINT NOT NULL UNIQUE REFERENCES marketplace.marketplace_provider(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    license_number  VARCHAR(128),
    license_expiry  DATE,
    specialties     JSONB NOT NULL DEFAULT '[]'::JSONB,   -- importacion, exportacion, transito, etc.
    portfolio_size  INTEGER NOT NULL DEFAULT 0,           -- numero de clientes activos ref.
    operates_at     JSONB NOT NULL DEFAULT '[]'::JSONB,   -- puertos / aduanas donde opera
    metadata        JSONB NOT NULL DEFAULT '{}'::JSONB
);

COMMENT ON TABLE marketplace.marketplace_customs_agent_profile IS
'Perfil especializado: agente aduanal.';

-- Consolidador de Carga
CREATE TABLE IF NOT EXISTS marketplace.marketplace_consolidator_profile (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id         BIGINT NOT NULL UNIQUE REFERENCES marketplace.marketplace_provider(id) ON DELETE CASCADE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    consolidation_types JSONB NOT NULL DEFAULT '[]'::JSONB,  -- LCL, FCL, groupage
    routes              JSONB NOT NULL DEFAULT '[]'::JSONB,
    container_types     JSONB NOT NULL DEFAULT '[]'::JSONB,
    metadata            JSONB NOT NULL DEFAULT '{}'::JSONB
);

COMMENT ON TABLE marketplace.marketplace_consolidator_profile IS
'Perfil especializado: consolidador de carga.';

-- Naviera / Línea Marítima
CREATE TABLE IF NOT EXISTS marketplace.marketplace_shipping_line_profile (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id     BIGINT NOT NULL UNIQUE REFERENCES marketplace.marketplace_provider(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    scac_code       VARCHAR(10),   -- Standard Carrier Alpha Code
    ports_of_call   JSONB NOT NULL DEFAULT '[]'::JSONB,
    services        JSONB NOT NULL DEFAULT '[]'::JSONB,  -- services/routes offered
    vessel_count    INTEGER NOT NULL DEFAULT 0,
    metadata        JSONB NOT NULL DEFAULT '{}'::JSONB
);

COMMENT ON TABLE marketplace.marketplace_shipping_line_profile IS
'Perfil especializado: naviera / línea marítima.';
