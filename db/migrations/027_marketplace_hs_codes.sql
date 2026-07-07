-- 027_marketplace_hs_codes.sql

CREATE TABLE IF NOT EXISTS marketplace.marketplace_hs_code (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(32) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    section_name VARCHAR(128),
    chapter_name VARCHAR(128),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Basic Seed Data
INSERT INTO marketplace.marketplace_hs_code (code, description, section_name, chapter_name) VALUES
('8708', 'Partes y accesorios de vehículos automóviles', 'Material de transporte', 'Vehículos automóviles'),
('8708.99.90.00', 'Los demás repuestos industriales y automotrices', 'Material de transporte', 'Vehículos automóviles'),
('8517.12.00.00', 'Teléfonos móviles (celulares) y de otras redes inalámbricas', 'Máquinas y aparatos eléctricos', 'Máquinas, aparatos y material eléctrico'),
('1006.30.90.00', 'Arroz semiblanqueado o blanqueado', 'Productos del reino vegetal', 'Cereales'),
('3004.90.99.00', 'Los demás medicamentos', 'Productos de las industrias químicas', 'Productos farmacéuticos')
ON CONFLICT (code) DO NOTHING;

-- Modificar marketplace_import_operation para agregar la relación
ALTER TABLE marketplace.marketplace_import_operation 
ADD COLUMN IF NOT EXISTS hs_code_id BIGINT REFERENCES marketplace.marketplace_hs_code(id);
