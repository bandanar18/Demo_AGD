-- 021_marketplace_wms_inventory.sql

-- Acta de Recepción y Romana
CREATE TABLE IF NOT EXISTS marketplace.marketplace_reception_act (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    import_operation_id BIGINT NOT NULL REFERENCES marketplace.marketplace_import_operation(id),
    appointment_id BIGINT REFERENCES marketplace.marketplace_tos_appointment(id),
    act_number VARCHAR(64) NOT NULL UNIQUE,
    gross_weight_kg NUMERIC(14,3) NOT NULL,
    tare_weight_kg NUMERIC(14,3) NOT NULL,
    net_weight_kg NUMERIC(14,3) GENERATED ALWAYS AS (gross_weight_kg - tare_weight_kg) STORED,
    declared_weight_kg NUMERIC(14,3),
    weight_difference_kg NUMERIC(14,3) GENERATED ALWAYS AS ((gross_weight_kg - tare_weight_kg) - COALESCE(declared_weight_kg, 0)) STORED,
    status VARCHAR(32) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'weighed', 'approved', 'disputed')),
    recorded_by BIGINT REFERENCES odoo_ref.res_users(id),
    observations TEXT
);

-- Líneas de Recepción (Contenedores o Bultos)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_reception_act_line (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reception_act_id BIGINT NOT NULL REFERENCES marketplace.marketplace_reception_act(id) ON DELETE CASCADE,
    item_type VARCHAR(32) NOT NULL
        CHECK (item_type IN ('container', 'pallet', 'loose')),
    item_reference VARCHAR(128) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    weight_kg NUMERIC(14,3),
    condition VARCHAR(64)
);

-- Inventario Actual (Stock)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_agd_inventory (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    location_id BIGINT NOT NULL REFERENCES marketplace.marketplace_agd_location(id),
    reception_act_id BIGINT REFERENCES marketplace.marketplace_reception_act(id),
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id),
    item_type VARCHAR(32) NOT NULL,
    item_reference VARCHAR(128) NOT NULL,
    quantity INTEGER NOT NULL,
    weight_kg NUMERIC(14,3),
    status VARCHAR(32) NOT NULL DEFAULT 'stored'
        CHECK (status IN ('stored', 'blocked', 'staging', 'dispatched'))
);

-- Movimientos de Inventario
CREATE TABLE IF NOT EXISTS marketplace.marketplace_agd_inventory_movement (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    inventory_id BIGINT NOT NULL REFERENCES marketplace.marketplace_agd_inventory(id),
    from_location_id BIGINT REFERENCES marketplace.marketplace_agd_location(id),
    to_location_id BIGINT REFERENCES marketplace.marketplace_agd_location(id),
    operator_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),
    movement_type VARCHAR(32) NOT NULL
        CHECK (movement_type IN ('inbound', 'relocation', 'picking', 'outbound')),
    reason TEXT
);
