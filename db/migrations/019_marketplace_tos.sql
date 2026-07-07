-- 019_marketplace_tos.sql

-- Slots / Cupos horarios del Almacén General de Depósito
CREATE TABLE IF NOT EXISTS marketplace.marketplace_tos_slot (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    agd_provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    slot_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    total_capacity INTEGER NOT NULL DEFAULT 10,
    booked_count INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_capacity CHECK (booked_count <= total_capacity),
    UNIQUE (agd_provider_id, slot_date, start_time)
);

-- Citas (Appointments) de entrada o salida
CREATE TABLE IF NOT EXISTS marketplace.marketplace_tos_appointment (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    slot_id BIGINT NOT NULL REFERENCES marketplace.marketplace_tos_slot(id),
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id),
    export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id),
    vehicle_id BIGINT NOT NULL REFERENCES marketplace.marketplace_vehicle(id),
    driver_id BIGINT NOT NULL REFERENCES marketplace.marketplace_driver(id),
    status VARCHAR(32) NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'arrived', 'completed', 'cancelled', 'no_show')),
    qr_token UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    notes TEXT,
    CONSTRAINT appointment_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT + (export_operation_id IS NOT NULL)::INT = 1)
);

-- Control de Accesos (Gate In / Gate Out)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_gate_control (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    appointment_id BIGINT NOT NULL REFERENCES marketplace.marketplace_tos_appointment(id),
    operator_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),
    event_type VARCHAR(32) NOT NULL
        CHECK (event_type IN ('gate_in', 'gate_out', 'rejected')),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observations TEXT
);
