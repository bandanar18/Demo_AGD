-- 029_discrepancy_formulas_severity.sql

ALTER TABLE marketplace.marketplace_discrepancy_item
ADD COLUMN expected_quantity NUMERIC(15, 4),
ADD COLUMN observed_quantity NUMERIC(15, 4),
ADD COLUMN expected_weight NUMERIC(15, 4),
ADD COLUMN observed_weight NUMERIC(15, 4),
ADD COLUMN severity_level INT2 DEFAULT 1;

-- Update existing seeds with severity levels
UPDATE marketplace.marketplace_discrepancy_item 
SET severity_level = 1, expected_weight = 25000, observed_weight = 25000 
WHERE field_name = 'Peso Bruto' AND result_type = 'coincidente';

UPDATE marketplace.marketplace_discrepancy_item 
SET severity_level = 5 
WHERE field_name = 'Número de Precinto' AND result_type = 'bloqueante';

UPDATE marketplace.marketplace_discrepancy_item 
SET severity_level = 2, expected_quantity = 1200, observed_quantity = 1198 
WHERE field_name = 'Cantidad de Bultos' AND result_type = 'diferencia_aceptable';
