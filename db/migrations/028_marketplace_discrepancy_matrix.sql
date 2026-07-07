-- 028_marketplace_discrepancy_matrix.sql

CREATE TABLE IF NOT EXISTS marketplace.marketplace_discrepancy_matrix (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    matrix_number VARCHAR(64) NOT NULL UNIQUE,
    operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id),
    customs_office VARCHAR(128),
    vessel_name VARCHAR(128),
    voyage_number VARCHAR(64),
    manifest_number VARCHAR(64),
    bl_number VARCHAR(64),
    dua_number VARCHAR(64),
    consignee_name VARCHAR(128),
    container_id VARCHAR(32),
    container_type VARCHAR(32),
    responsible_user_id BIGINT REFERENCES odoo_ref.res_users(id),
    status VARCHAR(32) NOT NULL DEFAULT 'En revisión', -- En revisión, validada, observada, cerrada
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS marketplace.marketplace_discrepancy_item (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    matrix_id BIGINT NOT NULL REFERENCES marketplace.marketplace_discrepancy_matrix(id) ON DELETE CASCADE,
    field_name VARCHAR(128) NOT NULL, -- Peso, Bultos, Marcas, Precintos...
    sidunea_value VARCHAR(255),
    agd_value VARCHAR(255),
    result_type VARCHAR(64) NOT NULL, -- coincidente, diferencia_aceptable, observado, no_conforme, bloqueante, pendiente, corregido, cerrado
    impact VARCHAR(32), -- Bajo, Medio, Alto, Critico
    action_recommended VARCHAR(255),
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Basic Seed for testing
INSERT INTO marketplace.marketplace_discrepancy_matrix 
(matrix_number, operation_id, customs_office, vessel_name, voyage_number, manifest_number, bl_number, dua_number, consignee_name, container_id, container_type) 
VALUES 
('CTL-008-2026-000145', (SELECT id FROM marketplace.marketplace_import_operation LIMIT 1), 'Aduana Marítima de Puerto Cabello', 'MV Caribe Trader', 'VZ-2206', 'MAN-2026-009875', 'MBL-PCAB-778899', 'DUA-2026-00012345', 'Comercializadora Caribe, C.A.', 'MSKU1234567', '40 HC')
ON CONFLICT DO NOTHING;

INSERT INTO marketplace.marketplace_discrepancy_item
(matrix_id, field_name, sidunea_value, agd_value, result_type, impact, action_recommended, remarks)
SELECT id, 'Peso Bruto', '25,000 kg', '25,000 kg', 'coincidente', 'Bajo', 'Continuar', 'Validación exitosa'
FROM marketplace.marketplace_discrepancy_matrix WHERE matrix_number = 'CTL-008-2026-000145'
ON CONFLICT DO NOTHING;

INSERT INTO marketplace.marketplace_discrepancy_item
(matrix_id, field_name, sidunea_value, agd_value, result_type, impact, action_recommended, remarks)
SELECT id, 'Número de Precinto', 'S123456', 'S123459', 'bloqueante', 'Critico', 'Detener operación e inspeccionar', 'Precinto violado o mal digitado'
FROM marketplace.marketplace_discrepancy_matrix WHERE matrix_number = 'CTL-008-2026-000145'
ON CONFLICT DO NOTHING;

INSERT INTO marketplace.marketplace_discrepancy_item
(matrix_id, field_name, sidunea_value, agd_value, result_type, impact, action_recommended, remarks)
SELECT id, 'Cantidad de Bultos', '1200', '1198', 'diferencia_aceptable', 'Bajo', 'Documentar y seguir', 'Diferencia menor al 2%'
FROM marketplace.marketplace_discrepancy_matrix WHERE matrix_number = 'CTL-008-2026-000145'
ON CONFLICT DO NOTHING;
