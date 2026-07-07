-- ============================================================================
-- Migración 001: Extensiones y esquemas
-- Fase 0 — Sprint 00
-- Referencia: BD.md §5
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE SCHEMA IF NOT EXISTS odoo_ref;
CREATE SCHEMA IF NOT EXISTS marketplace;

COMMENT ON SCHEMA odoo_ref IS
    'Esquema autónomo inspirado en modelos normalizados de Odoo. No es una base Odoo y no existe sincronización.';

COMMENT ON SCHEMA marketplace IS
    'Esquema propio del Marketplace Logístico AGD, TOS, WMS y gobernanza documental SIDUNEA referencial.';
