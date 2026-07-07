-- ============================================================================
-- Migración 004: Audit trail base
-- Fase 0 — Sprint 00
-- Referencia: Rules.md §13, BD.md §4.2
--
-- Cada operación registra: usuario, empresa, rol, permiso, entidad, FUR, acción,
-- estado anterior, estado nuevo, fecha/hora, origen, correlation ID, metadata,
-- evidencia y resultado.
--
-- No se borran físicamente sin política autorizada.
-- ============================================================================

CREATE TABLE IF NOT EXISTS marketplace.marketplace_audit_log (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Quién
    user_id BIGINT REFERENCES odoo_ref.res_users(id),
    actor_partner_id BIGINT REFERENCES odoo_ref.res_partner(id),
    company_id BIGINT REFERENCES odoo_ref.res_partner(id),
    role_codes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],

    -- Qué
    model_name VARCHAR(128) NOT NULL,
    record_id BIGINT,
    record_uuid UUID,
    action VARCHAR(64) NOT NULL,
    permission VARCHAR(64),

    -- Cambios
    state_before JSONB,
    state_after JSONB,
    diff JSONB,

    -- Contexto
    correlation_id UUID,
    request_id UUID,
    ip_address VARCHAR(64),
    user_agent VARCHAR(255),
    source VARCHAR(64) NOT NULL DEFAULT 'api',

    -- Resultado
    result VARCHAR(24) NOT NULL DEFAULT 'success'
        CHECK (result IN ('success','denied','error','partial')),
    error_message TEXT,

    -- Vínculo con expediente (FUR-CASE), aún sin tabla creada — referencia lógica
    logistics_case_id BIGINT,
    logistics_case_uuid UUID,

    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

CREATE INDEX IF NOT EXISTS idx_audit_user ON marketplace.marketplace_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_company ON marketplace.marketplace_audit_log(company_id);
CREATE INDEX IF NOT EXISTS idx_audit_model_record ON marketplace.marketplace_audit_log(model_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_correlation ON marketplace.marketplace_audit_log(correlation_id);
CREATE INDEX IF NOT EXISTS idx_audit_case ON marketplace.marketplace_audit_log(logistics_case_id);
CREATE INDEX IF NOT EXISTS idx_audit_occurred ON marketplace.marketplace_audit_log(occurred_at DESC);

COMMENT ON TABLE marketplace.marketplace_audit_log IS
    'Audit trail global. Toda mutación registra usuario, rol, empresa, modelo, antes/después, correlation ID.';

-- ---------- Trigger: bloquear DELETE físico salvo rol de retención ----------
CREATE OR REPLACE FUNCTION marketplace.prevent_audit_delete()
RETURNS TRIGGER AS $$
BEGIN
    IF current_setting('app.retention_override', TRUE) <> 'true' THEN
        RAISE EXCEPTION 'No se permite borrar audit trail sin política de retención autorizada.';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_audit_delete ON marketplace.marketplace_audit_log;
CREATE TRIGGER trg_prevent_audit_delete
    BEFORE DELETE ON marketplace.marketplace_audit_log
    FOR EACH ROW EXECUTE FUNCTION marketplace.prevent_audit_delete();
