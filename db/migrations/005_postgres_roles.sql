-- ============================================================================
-- Migración 005: Roles de PostgreSQL (separación de privilegios)
-- Fase 0 — Sprint 00
-- Referencia: BD.md §10
--
-- Estos roles son técnicos (componentes de la app), distintos de los roles
-- funcionales del producto (que viven en res_groups + ir_model_access).
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'marketplace_migrator') THEN
        CREATE ROLE marketplace_migrator NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'marketplace_api') THEN
        CREATE ROLE marketplace_api NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'marketplace_readonly') THEN
        CREATE ROLE marketplace_readonly NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'marketplace_auditor') THEN
        CREATE ROLE marketplace_auditor NOLOGIN;
    END IF;
END
$$;

-- Esquemas
GRANT USAGE ON SCHEMA odoo_ref, marketplace TO marketplace_api, marketplace_readonly, marketplace_auditor;
GRANT CREATE, USAGE ON SCHEMA odoo_ref, marketplace TO marketplace_migrator;

-- API: lectura/escritura en marketplace, lectura en odoo_ref
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA marketplace TO marketplace_api;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA odoo_ref TO marketplace_api;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA odoo_ref, marketplace TO marketplace_api;

-- Defaults para tablas futuras
ALTER DEFAULT PRIVILEGES IN SCHEMA marketplace
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO marketplace_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA odoo_ref
    GRANT SELECT, INSERT, UPDATE ON TABLES TO marketplace_api;
ALTER DEFAULT PRIVILEGES IN SCHEMA odoo_ref, marketplace
    GRANT USAGE ON SEQUENCES TO marketplace_api;

-- Read-only: SELECT en todo
GRANT SELECT ON ALL TABLES IN SCHEMA odoo_ref, marketplace TO marketplace_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA odoo_ref, marketplace
    GRANT SELECT ON TABLES TO marketplace_readonly;

-- Auditor: solo audit log y futuras tablas de auditoría
GRANT SELECT ON marketplace.marketplace_audit_log TO marketplace_auditor;
