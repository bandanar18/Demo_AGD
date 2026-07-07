-- 013_catalog_seed.sql
-- Datos iniciales base para catálogo (categorías de UOM, unidades básicas y categorías de servicio)

BEGIN;

-- 1. Insertar categorías de unidades de medida (si no existen)
INSERT INTO odoo_ref.uom_category (name, active) VALUES
    ('Unidad', true),
    ('Peso', true),
    ('Volumen', true),
    ('Tiempo', true),
    ('Longitud', true)
ON CONFLICT DO NOTHING;

-- 2. Insertar unidades de medida básicas
-- Suponiendo que las IDs de categoría coinciden con el orden de inserción (1=Unidad, 2=Peso, 3=Volumen, 4=Tiempo, 5=Longitud)
-- En PostgreSQL se puede usar un subquery para mayor seguridad.
INSERT INTO odoo_ref.uom_uom (category_id, name, uom_type, factor, rounding)
SELECT id, 'Unidad (Units)', 'reference', 1.0, 1.0 FROM odoo_ref.uom_category WHERE name = 'Unidad'
ON CONFLICT DO NOTHING;

INSERT INTO odoo_ref.uom_uom (category_id, name, uom_type, factor, rounding)
SELECT id, 'Kilogramos (kg)', 'reference', 1.0, 0.001 FROM odoo_ref.uom_category WHERE name = 'Peso'
ON CONFLICT DO NOTHING;

INSERT INTO odoo_ref.uom_uom (category_id, name, uom_type, factor, rounding)
SELECT id, 'Toneladas (t)', 'bigger', 1000.0, 0.001 FROM odoo_ref.uom_category WHERE name = 'Peso'
ON CONFLICT DO NOTHING;

INSERT INTO odoo_ref.uom_uom (category_id, name, uom_type, factor, rounding)
SELECT id, 'Metros Cúbicos (m3)', 'reference', 1.0, 0.001 FROM odoo_ref.uom_category WHERE name = 'Volumen'
ON CONFLICT DO NOTHING;

INSERT INTO odoo_ref.uom_uom (category_id, name, uom_type, factor, rounding)
SELECT id, 'Días', 'reference', 1.0, 1.0 FROM odoo_ref.uom_category WHERE name = 'Tiempo'
ON CONFLICT DO NOTHING;

INSERT INTO odoo_ref.uom_uom (category_id, name, uom_type, factor, rounding)
SELECT id, 'Horas', 'smaller', 0.041666, 0.01 FROM odoo_ref.uom_category WHERE name = 'Tiempo'
ON CONFLICT DO NOTHING;

-- 3. Insertar categorías de servicio del Marketplace
INSERT INTO marketplace.marketplace_service_category (name, slug, description, icon) VALUES
    ('Almacenaje', 'almacenaje', 'Servicios de depósito y resguardo de mercancía', '🏭'),
    ('Transporte Terrestre', 'transporte-terrestre', 'Fletes y acarreo de contenedores o carga suelta', '🚛'),
    ('Agenciamiento Aduanal', 'agenciamiento-aduanal', 'Nacionalización, exportación y trámites aduaneros', '📋'),
    ('Operaciones Portuarias', 'operaciones-portuarias', 'Carga, descarga, estiba y desestiba en puertos', '⚓'),
    ('Servicios Auxiliares', 'servicios-auxiliares', 'Pesaje, fumigación, embalaje, inspección y otros', '🔧'),
    ('Seguros', 'seguros', 'Pólizas de seguro de carga y contenedores', '🛡️')
ON CONFLICT (slug) DO NOTHING;

COMMIT;
