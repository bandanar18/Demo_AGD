-- Migration 032: Vessel, Voyage, SiduneaStatusLog
-- Naviera/Consolidador core entities + SIDUNEA status tracking
-- Run: psql -U agd_user -d agd_sidunea -f db/migrations/032_vessel_voyage_statuslog.sql

BEGIN;

-- ────────────────────────────────────────────────────────────────────────────
-- Vessels (Buques)
-- ────────────────────────────────────────────────────────────────────────────

DROP TABLE IF EXISTS marketplace.marketplace_sidunea_status_log CASCADE;
DROP TABLE IF EXISTS marketplace.marketplace_bill_of_lading CASCADE;
DROP TABLE IF EXISTS marketplace.marketplace_voyage CASCADE;
DROP TABLE IF EXISTS marketplace.marketplace_vessel CASCADE;

CREATE TABLE marketplace.marketplace_vessel (
  id                SERIAL PRIMARY KEY,
  uuid              UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  provider_id       INTEGER REFERENCES odoo_ref.res_partner(id),
  imo_number        VARCHAR(20) UNIQUE,                        -- IMO vessel ID
  name              VARCHAR(200) NOT NULL,
  vessel_type       VARCHAR(50) NOT NULL DEFAULT 'container',  -- container, bulk, tanker, roro
  flag_country      VARCHAR(3),                                -- ISO 3166-1 alpha-3
  gross_tonnage     NUMERIC(12,2),
  net_tonnage       NUMERIC(12,2),
  year_built        SMALLINT,
  operator_name     VARCHAR(200),
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ
);

COMMENT ON TABLE marketplace.marketplace_vessel IS 'Registro de buques/embarcaciones para Navieras y Consolidadores';

-- ────────────────────────────────────────────────────────────────────────────
-- Voyages (Viajes / Travesías)
-- ────────────────────────────────────────────────────────────────────────────

CREATE TABLE marketplace.marketplace_voyage (
  id                  SERIAL PRIMARY KEY,
  uuid                UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  vessel_id           INTEGER NOT NULL REFERENCES marketplace.marketplace_vessel(id),
  voyage_number       VARCHAR(50) NOT NULL,                       -- unique voyage code
  provider_id         INTEGER REFERENCES odoo_ref.res_partner(id),
  port_of_loading     VARCHAR(100),                               -- POL (ej. Puerto Cabello)
  port_of_discharge   VARCHAR(100),                               -- POD
  eta                 TIMESTAMPTZ,                                -- Estimated Time of Arrival
  etd                 TIMESTAMPTZ,                                -- Estimated Time of Departure
  ata                 TIMESTAMPTZ,                                -- Actual Time of Arrival
  atd                 TIMESTAMPTZ,                                -- Actual Time of Departure
  status              VARCHAR(30) NOT NULL DEFAULT 'scheduled',   -- scheduled, in_transit, arrived, completed, cancelled
  notes               TEXT,
  active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at          TIMESTAMPTZ,
  UNIQUE (vessel_id, voyage_number)
);

COMMENT ON TABLE marketplace.marketplace_voyage IS 'Viajes/travesías asociadas a buques. Cada voyage puede tener múltiples BLs.';

-- ────────────────────────────────────────────────────────────────────────────
-- Bill of Lading (B/L)
-- ────────────────────────────────────────────────────────────────────────────

CREATE TABLE marketplace.marketplace_bill_of_lading (
  id                  SERIAL PRIMARY KEY,
  uuid                UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  voyage_id           INTEGER NOT NULL REFERENCES marketplace.marketplace_voyage(id),
  bl_number           VARCHAR(100) NOT NULL UNIQUE,
  shipper_id          INTEGER REFERENCES odoo_ref.res_partner(id),
  consignee_id        INTEGER REFERENCES odoo_ref.res_partner(id),
  notify_party_id     INTEGER REFERENCES odoo_ref.res_partner(id),
  import_operation_id INTEGER REFERENCES marketplace.marketplace_import_operation(id),
  export_operation_id INTEGER REFERENCES marketplace.marketplace_export_operation(id),
  goods_description   TEXT,
  container_count     INTEGER DEFAULT 0,
  gross_weight_kg     NUMERIC(14,3),
  bl_type             VARCHAR(20) DEFAULT 'original',          -- original, seaway, express
  status              VARCHAR(30) NOT NULL DEFAULT 'draft',    -- draft, issued, surrendered, released
  issued_at           TIMESTAMPTZ,
  released_at         TIMESTAMPTZ,
  active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE marketplace.marketplace_bill_of_lading IS 'Bill of Lading (B/L) emitido por la naviera para cada embarque.';

-- ────────────────────────────────────────────────────────────────────────────
-- SIDUNEA Status Log (Canal aduanal y estado de despacho)
-- ────────────────────────────────────────────────────────────────────────────

CREATE TABLE marketplace.marketplace_sidunea_status_log (
  id                  SERIAL PRIMARY KEY,
  import_operation_id INTEGER REFERENCES marketplace.marketplace_import_operation(id),
  export_operation_id INTEGER REFERENCES marketplace.marketplace_export_operation(id),
  reference_id        INTEGER REFERENCES marketplace.marketplace_sidunea_reference(id),
  status_type         VARCHAR(50) NOT NULL,                    -- channel_assigned, selectivity_updated, dua_approved, dua_rejected, payment_registered, cleared
  canal               VARCHAR(20),                             -- verde, amarillo, rojo
  dua_number          VARCHAR(100),
  payload             JSONB DEFAULT '{}',                      -- raw data from SIDUNEA
  is_official         BOOLEAN NOT NULL DEFAULT FALSE,
  recorded_by         INTEGER REFERENCES odoo_ref.res_users(id),
  occurred_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE marketplace.marketplace_sidunea_status_log IS 'Log de estados del canal aduanal SIDUNEA (verde/amarillo/rojo) por operación.';

-- ────────────────────────────────────────────────────────────────────────────
-- Indexes
-- ────────────────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_vessel_provider ON marketplace.marketplace_vessel(provider_id);
CREATE INDEX IF NOT EXISTS idx_voyage_vessel ON marketplace.marketplace_voyage(vessel_id);
CREATE INDEX IF NOT EXISTS idx_voyage_status ON marketplace.marketplace_voyage(status);
CREATE INDEX IF NOT EXISTS idx_bl_voyage ON marketplace.marketplace_bill_of_lading(voyage_id);
CREATE INDEX IF NOT EXISTS idx_bl_import_op ON marketplace.marketplace_bill_of_lading(import_operation_id);
CREATE INDEX IF NOT EXISTS idx_sidunea_log_import ON marketplace.marketplace_sidunea_status_log(import_operation_id);
CREATE INDEX IF NOT EXISTS idx_sidunea_log_canal ON marketplace.marketplace_sidunea_status_log(canal);

COMMIT;
