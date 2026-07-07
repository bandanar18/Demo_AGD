-- 030_discrepancy_integral_matrix.sql

ALTER TABLE marketplace.marketplace_discrepancy_item
ADD COLUMN stage_values JSONB DEFAULT '{}'::jsonb,
ADD COLUMN source_document VARCHAR(128),
ADD COLUMN responsible_role VARCHAR(128),
ADD COLUMN resolution_status VARCHAR(64) DEFAULT 'Pendiente';

-- Seed data for new fields
UPDATE marketplace.marketplace_discrepancy_item 
SET 
  stage_values = '{"man": "20.500", "bl": "20.500", "dua": "20.500", "reception": "20.300", "inventory": "20.500", "dispatch": "19.850", "gate_out": "19.920"}'::jsonb,
  source_document = 'Acta de recepción',
  responsible_role = 'Operador AGD',
  resolution_status = 'Pendiente'
WHERE field_name = 'Peso Bruto';

UPDATE marketplace.marketplace_discrepancy_item 
SET 
  stage_values = '{"man": "AB123456", "bl": "AB123456", "dua": "AB123456", "reception": "CD654321", "inventory": "CD654321", "dispatch": "CD654321", "gate_out": "CD654321"}'::jsonb,
  source_document = 'Acta de recepción',
  responsible_role = 'Operador AGD',
  resolution_status = 'Corregido'
WHERE field_name = 'Número de Precinto';

UPDATE marketplace.marketplace_discrepancy_item 
SET 
  stage_values = '{"man": "1.000", "bl": "1.000", "dua": "1.000", "reception": "995", "inventory": "1.000", "dispatch": "980", "gate_out": "985"}'::jsonb,
  source_document = 'Inventario AGD',
  responsible_role = 'Operador AGD',
  resolution_status = 'Corregido'
WHERE field_name = 'Cantidad de Bultos';
