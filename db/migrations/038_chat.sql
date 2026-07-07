-- Migration 038: Live chat between customs agent and client
-- Chat room: one per quotation
CREATE TABLE IF NOT EXISTS marketplace.marketplace_chat_room (
  id           BIGSERIAL PRIMARY KEY,
  uuid         UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  quotation_id BIGINT NOT NULL REFERENCES marketplace.marketplace_quotation(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(quotation_id)
);

-- Chat messages
CREATE TABLE IF NOT EXISTS marketplace.marketplace_chat_message (
  id        BIGSERIAL PRIMARY KEY,
  uuid      UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  room_id   BIGINT NOT NULL REFERENCES marketplace.marketplace_chat_room(id) ON DELETE CASCADE,
  sender_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id),
  content   TEXT NOT NULL,
  read_at   TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_message_room_created ON marketplace.marketplace_chat_message(room_id, created_at);
CREATE INDEX IF NOT EXISTS idx_chat_message_sender       ON marketplace.marketplace_chat_message(sender_id);
