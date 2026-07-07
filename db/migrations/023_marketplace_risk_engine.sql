-- 023_marketplace_risk_engine.sql

-- Catálogo de Reglas de Riesgo Paramétricas
CREATE TABLE IF NOT EXISTS marketplace.marketplace_risk_rule (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(128) NOT NULL,
    description TEXT,
    severity VARCHAR(32) NOT NULL DEFAULT 'medium'
        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    parameters JSONB NOT NULL DEFAULT '{}'::JSONB
);

-- Inserción de Reglas Básicas (MVP)
INSERT INTO marketplace.marketplace_risk_rule (code, name, description, severity, parameters)
VALUES 
('weight_mismatch_5', 'Diferencia de Peso > 5%', 'Detecta si la diferencia entre la Romana (WMS) y el documento oficial (SIDUNEA) es mayor al 5%.', 'high', '{"threshold_percentage": 5}'),
('customs_red_channel', 'Canal Rojo SIDUNEA', 'La aduana ha marcado el expediente con canal rojo (inspección física).', 'critical', '{}')
ON CONFLICT (code) DO NOTHING;

-- Registro de Evaluaciones del Motor
CREATE TABLE IF NOT EXISTS marketplace.marketplace_risk_evaluation (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    import_operation_id BIGINT REFERENCES marketplace.marketplace_import_operation(id) ON DELETE CASCADE,
    export_operation_id BIGINT REFERENCES marketplace.marketplace_export_operation(id) ON DELETE CASCADE,
    evaluated_by BIGINT REFERENCES odoo_ref.res_users(id),
    status VARCHAR(32) NOT NULL DEFAULT 'passed'
        CHECK (status IN ('passed', 'flagged', 'error')),
    summary TEXT,
    CONSTRAINT risk_eval_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT + (export_operation_id IS NOT NULL)::INT = 1)
);

-- Alertas Generadas
CREATE TABLE IF NOT EXISTS marketplace.marketplace_risk_alert (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    evaluation_id BIGINT NOT NULL REFERENCES marketplace.marketplace_risk_evaluation(id) ON DELETE CASCADE,
    rule_id BIGINT NOT NULL REFERENCES marketplace.marketplace_risk_rule(id),
    status VARCHAR(32) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'resolved', 'ignored')),
    detected_value TEXT,
    expected_value TEXT,
    resolved_at TIMESTAMPTZ,
    resolved_by BIGINT REFERENCES odoo_ref.res_users(id),
    resolution_notes TEXT
);
