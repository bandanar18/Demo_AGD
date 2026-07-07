-- 035_service_images.sql
-- Soporte de fotos para servicios del marketplace.
-- images: arreglo JSON de rutas relativas (p.ej. ["/uploads/abc.jpg", ...]).
-- La primera imagen del arreglo se usa como portada.

ALTER TABLE marketplace.marketplace_logistics_service
  ADD COLUMN IF NOT EXISTS images jsonb NOT NULL DEFAULT '[]'::jsonb;
