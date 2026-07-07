-- Migration 040: Transport Orders + Tracking
-- Habilita el rastreo de transporte del rol transportista.
-- Las entidades TransportOrder / TransportTracking ya existían y estaban en ALL_ENTITIES,
-- pero las tablas nunca se crearon. Este DDL coincide exactamente con esas entidades.
-- Run: psql -U agd_user -d agd_sidunea -f db/migrations/040_marketplace_transport_orders.sql

BEGIN;

CREATE TABLE IF NOT EXISTS marketplace.marketplace_transport_order (
  id                     BIGSERIAL PRIMARY KEY,
  uuid                   UUID NOT NULL DEFAULT gen_random_uuid(),
  active                 BOOLEAN NOT NULL DEFAULT TRUE,
  created_by             BIGINT REFERENCES odoo_ref.res_users(id),
  updated_by             BIGINT REFERENCES odoo_ref.res_users(id),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at             TIMESTAMPTZ,
  transport_order_number VARCHAR(64) NOT NULL UNIQUE,
  logistics_order_id     BIGINT REFERENCES marketplace.marketplace_logistics_order(id),
  carrier_provider_id    BIGINT REFERENCES marketplace.marketplace_provider(id),
  vehicle_id             BIGINT REFERENCES marketplace.marketplace_vehicle(id),
  driver_id              BIGINT REFERENCES marketplace.marketplace_driver(id),
  origin                 JSONB NOT NULL DEFAULT '{}',
  destination            JSONB NOT NULL DEFAULT '{}',
  cargo_details          JSONB NOT NULL DEFAULT '{}',
  scheduled_pickup_at    TIMESTAMPTZ,
  scheduled_delivery_at  TIMESTAMPTZ,
  actual_pickup_at       TIMESTAMPTZ,
  actual_delivery_at     TIMESTAMPTZ,
  state                  VARCHAR(32) NOT NULL DEFAULT 'pending',   -- pending, assigned, in_transit, arrived, delayed, completed
  pod_attachment_id      BIGINT
);

COMMENT ON TABLE marketplace.marketplace_transport_order IS 'Órdenes de transporte terrestre asignadas a un proveedor carrier';

CREATE INDEX IF NOT EXISTS idx_transport_order_carrier   ON marketplace.marketplace_transport_order(carrier_provider_id);
CREATE INDEX IF NOT EXISTS idx_transport_order_state     ON marketplace.marketplace_transport_order(state);
CREATE INDEX IF NOT EXISTS idx_transport_order_logistics ON marketplace.marketplace_transport_order(logistics_order_id);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_transport_tracking (
  id                 BIGSERIAL PRIMARY KEY,
  uuid               UUID NOT NULL DEFAULT gen_random_uuid(),
  active             BOOLEAN NOT NULL DEFAULT TRUE,
  created_by         BIGINT REFERENCES odoo_ref.res_users(id),
  updated_by         BIGINT REFERENCES odoo_ref.res_users(id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at         TIMESTAMPTZ,
  transport_order_id BIGINT NOT NULL REFERENCES marketplace.marketplace_transport_order(id) ON DELETE CASCADE,
  status             VARCHAR(32) NOT NULL,
  event_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  latitude           NUMERIC(10,7),
  longitude          NUMERIC(10,7),
  speed_kph          NUMERIC(6,2),
  source             VARCHAR(32),
  notes              TEXT,
  payload            JSONB NOT NULL DEFAULT '{}'
);

COMMENT ON TABLE marketplace.marketplace_transport_tracking IS 'Eventos de rastreo (GPS/check-ins) de una orden de transporte';

CREATE INDEX IF NOT EXISTS idx_transport_tracking_order ON marketplace.marketplace_transport_tracking(transport_order_id);

COMMIT;
