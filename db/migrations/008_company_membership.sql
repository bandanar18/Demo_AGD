-- =============================================================================
-- Migration 008 — company membership & invitations
-- Phase 1 · Sprints 02-03 · Identidad y Actores
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 8.1 Company membership (usuario ↔ empresa con rol_scope)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketplace.marketplace_company_membership (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid            UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- User and company (both reference odoo_ref)
    user_id         BIGINT NOT NULL REFERENCES odoo_ref.res_users(id) ON DELETE CASCADE,
    partner_id      BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id) ON DELETE CASCADE,

    -- Role scope within the company
    role_scope      VARCHAR(64) NOT NULL
        CHECK (role_scope IN (
            'admin','operator','approver','financial',
            'viewer','customs_agent','driver','dispatcher'
        )),

    -- Lifecycle
    status          VARCHAR(24) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','active','suspended','removed')),

    -- Who approved / removed
    approved_by     BIGINT REFERENCES odoo_ref.res_users(id),
    approved_at     TIMESTAMPTZ,
    removed_by      BIGINT REFERENCES odoo_ref.res_users(id),
    removed_at      TIMESTAMPTZ,
    removal_reason  TEXT,

    -- One active membership per user per company
    UNIQUE (user_id, partner_id)
);

CREATE INDEX IF NOT EXISTS idx_mp_membership_user    ON marketplace.marketplace_company_membership(user_id);
CREATE INDEX IF NOT EXISTS idx_mp_membership_company ON marketplace.marketplace_company_membership(partner_id);
CREATE INDEX IF NOT EXISTS idx_mp_membership_status  ON marketplace.marketplace_company_membership(status);

COMMENT ON TABLE marketplace.marketplace_company_membership IS
'Vinculación usuario ↔ empresa con rol_scope, estado y trazabilidad de aprobación.';

-- ---------------------------------------------------------------------------
-- 8.2 Company invitation (código de invitación, expiración, rol destino)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marketplace.marketplace_company_invitation (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid            UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    partner_id      BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id) ON DELETE CASCADE,
    invited_by      BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),

    -- Invitation target (email, not yet a user necessarily)
    invitee_email   VARCHAR(255) NOT NULL,
    role_scope      VARCHAR(64) NOT NULL
        CHECK (role_scope IN (
            'admin','operator','approver','financial',
            'viewer','customs_agent','driver','dispatcher'
        )),

    -- Token-based acceptance
    token           VARCHAR(128) NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
    expires_at      TIMESTAMPTZ NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '72 hours'),

    -- Status
    status          VARCHAR(24) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','accepted','expired','cancelled')),
    accepted_by     BIGINT REFERENCES odoo_ref.res_users(id),
    accepted_at     TIMESTAMPTZ,

    notes           TEXT
);

CREATE INDEX IF NOT EXISTS idx_mp_invitation_company ON marketplace.marketplace_company_invitation(partner_id);
CREATE INDEX IF NOT EXISTS idx_mp_invitation_token   ON marketplace.marketplace_company_invitation(token);
CREATE INDEX IF NOT EXISTS idx_mp_invitation_email   ON marketplace.marketplace_company_invitation(invitee_email);
CREATE INDEX IF NOT EXISTS idx_mp_invitation_status  ON marketplace.marketplace_company_invitation(status);

COMMENT ON TABLE marketplace.marketplace_company_invitation IS
'Invitaciones para vincular usuarios a empresas con rol_scope definido.';
