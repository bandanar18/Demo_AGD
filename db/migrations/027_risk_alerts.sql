-- Migration 027: Tabla de alertas de riesgo persistente
-- Fecha: 2026-06-17
-- Propósito: Persistir alertas del motor de riesgo entre reinicios del servidor

DROP TABLE IF EXISTS marketplace.marketplace_risk_alert CASCADE;

CREATE TABLE marketplace.marketplace_risk_alert (
  id                BIGSERIAL PRIMARY KEY,
  uuid              UUID NOT NULL DEFAULT gen_random_uuid(),
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_by        BIGINT,
  updated_by        BIGINT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ,

  -- Relación con operación
  operation_id      BIGINT NOT NULL,

  -- Regla disparada
  rule_code         VARCHAR(64) NOT NULL,
  rule_name         VARCHAR(255) NOT NULL,
  severity          VARCHAR(16) NOT NULL DEFAULT 'warning'
                    CHECK (severity IN ('info','warning','high','critical')),
  status            VARCHAR(16) NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','resolved','ignored')),

  -- Valores detectados
  detected_value    TEXT,
  expected_value    TEXT,
  description       TEXT,

  -- Resolución
  resolution_notes  TEXT,
  resolved_by       BIGINT,
  resolved_at       TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_risk_alert_operation ON marketplace.marketplace_risk_alert (operation_id);
CREATE INDEX IF NOT EXISTS idx_risk_alert_status    ON marketplace.marketplace_risk_alert (status);
CREATE INDEX IF NOT EXISTS idx_risk_alert_severity  ON marketplace.marketplace_risk_alert (severity);

COMMENT ON TABLE marketplace.marketplace_risk_alert IS 'Alertas persistentes del motor de control y riesgo';
