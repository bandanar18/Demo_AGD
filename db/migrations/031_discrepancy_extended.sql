-- 031_discrepancy_extended.sql

-- Ampliar marketplace_discrepancy_item
ALTER TABLE marketplace.marketplace_discrepancy_item
ADD COLUMN rule_broken VARCHAR(255),
ADD COLUMN probable_cause TEXT,
ADD COLUMN immediate_action TEXT,
ADD COLUMN approver_name VARCHAR(128),
ADD COLUMN deadline_date DATE,
ADD COLUMN evidence_list JSONB DEFAULT '[]'::jsonb,
ADD COLUMN checklist_status JSONB DEFAULT '{}'::jsonb;

-- Tabla de Auditoría (Audit Trail)
CREATE TABLE IF NOT EXISTS marketplace.marketplace_discrepancy_audit (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id BIGINT REFERENCES marketplace.marketplace_discrepancy_item(id) ON DELETE CASCADE,
    modified_by VARCHAR(128) NOT NULL,
    modification_reason TEXT,
    old_value JSONB,
    new_value JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster audit queries
CREATE INDEX idx_discrepancy_audit_item_id ON marketplace.marketplace_discrepancy_audit(item_id);
