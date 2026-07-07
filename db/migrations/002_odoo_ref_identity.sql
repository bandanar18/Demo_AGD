-- ============================================================================
-- Migración 002: Identidad estilo Odoo (res_partner, res_users, res_groups)
-- Fase 0 — Sprint 00
-- Referencia: BD.md §6.1, §6.2, §6.3
-- ============================================================================

-- ---------- res_partner ----------
CREATE TABLE IF NOT EXISTS odoo_ref.res_partner (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id BIGINT REFERENCES odoo_ref.res_partner(id),
    company_type VARCHAR(20) NOT NULL DEFAULT 'company'
        CHECK (company_type IN ('person','company')),
    name VARCHAR(255) NOT NULL,
    vat VARCHAR(64),
    email VARCHAR(255),
    phone VARCHAR(64),
    mobile VARCHAR(64),
    street VARCHAR(255),
    street2 VARCHAR(255),
    city VARCHAR(128),
    state_name VARCHAR(128),
    country_code CHAR(2),
    zip VARCHAR(32),
    website VARCHAR(255),
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_res_partner_email ON odoo_ref.res_partner(email);
CREATE INDEX IF NOT EXISTS idx_res_partner_vat ON odoo_ref.res_partner(vat);
CREATE INDEX IF NOT EXISTS idx_res_partner_active ON odoo_ref.res_partner(active) WHERE active = TRUE;

COMMENT ON TABLE odoo_ref.res_partner IS 'Referencia estilo Odoo res.partner — personas y empresas.';

-- ---------- res_users ----------
CREATE TABLE IF NOT EXISTS odoo_ref.res_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    partner_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    login VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    share BOOLEAN NOT NULL DEFAULT FALSE,
    timezone VARCHAR(64) DEFAULT 'America/Caracas',
    language_code VARCHAR(16) DEFAULT 'es_VE',
    last_login_at TIMESTAMPTZ,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_res_users_partner ON odoo_ref.res_users(partner_id);
CREATE INDEX IF NOT EXISTS idx_res_users_active ON odoo_ref.res_users(active) WHERE active = TRUE;

COMMENT ON TABLE odoo_ref.res_users IS 'Referencia estilo Odoo res.users — credenciales y sesión.';

-- ---------- res_groups ----------
CREATE TABLE IF NOT EXISTS odoo_ref.res_groups (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(128) NOT NULL UNIQUE,
    category VARCHAR(128),
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_res_groups_category ON odoo_ref.res_groups(category);

COMMENT ON TABLE odoo_ref.res_groups IS 'Referencia estilo Odoo res.groups — roles y grupos del sistema.';

-- ---------- res_groups_users_rel (Many2many) ----------
CREATE TABLE IF NOT EXISTS odoo_ref.res_groups_users_rel (
    group_id BIGINT NOT NULL REFERENCES odoo_ref.res_groups(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_res_groups_users_rel_user ON odoo_ref.res_groups_users_rel(user_id);

COMMENT ON TABLE odoo_ref.res_groups_users_rel IS 'Relación Many2many usuarios-grupos estilo Odoo.';

-- ---------- Refresh tokens (no Odoo, soporte propio para JWT refresh) ----------
CREATE TABLE IF NOT EXISTS odoo_ref.auth_refresh_token (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    replaced_by_token_hash TEXT,
    user_agent VARCHAR(255),
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_auth_refresh_user ON odoo_ref.auth_refresh_token(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_refresh_expires ON odoo_ref.auth_refresh_token(expires_at);

COMMENT ON TABLE odoo_ref.auth_refresh_token IS 'Tokens de refresh JWT, rotativos. Revocación por hash.';
