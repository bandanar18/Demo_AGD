const path = require('path');
const { Client } = require('pg');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env') });

const client = new Client({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  database: process.env.POSTGRES_DB || 'agd_sidunea',
  user: process.env.POSTGRES_USER || 'agd_user',
  password: process.env.POSTGRES_PASSWORD || 'agd_password',
});

(async () => {
  await client.connect();
  const q = async (label, sql, params) => {
    try {
      const r = await client.query(sql, params);
      console.log(`\n=== ${label} ===`);
      console.table(r.rows);
      return r.rows;
    } catch (e) {
      console.log(`\n=== ${label} -> ERROR: ${e.message}`);
      return null;
    }
  };

  // 1. Columns of chat_room / chat_message as they really exist
  await q('chat_room columns', `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema='marketplace' AND table_name='marketplace_chat_room' ORDER BY ordinal_position`);
  await q('chat_message columns', `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema='marketplace' AND table_name='marketplace_chat_message' ORDER BY ordinal_position`);

  // 2. Simulate getOrCreateRoom(5)
  let rooms = await q('existing room for q5', `SELECT * FROM marketplace.marketplace_chat_room WHERE quotation_id = 5`);
  if (rooms && rooms.length === 0) {
    rooms = await q('INSERT room q5', `INSERT INTO marketplace.marketplace_chat_room (quotation_id) VALUES (5) RETURNING *`);
  }
  const roomId = rooms && rooms[0] ? rooms[0].id : null;
  console.log('\nroomId =', roomId);

  if (roomId) {
    // 3. Simulate getMessages(roomId) -- the exact join the service runs
    await q('getMessages join', `
      SELECT m.id AS id, m.uuid AS uuid, m.sender_id AS "senderId",
             u.login AS "senderLogin",
             COALESCE(p.name, u.login) AS "senderName",
             m.content AS content, m.read_at AS "readAt", m.created_at AS "createdAt"
      FROM marketplace.marketplace_chat_message m
      LEFT JOIN odoo_ref.res_users u ON u.id = m.sender_id
      LEFT JOIN odoo_ref.res_partner p ON p.id = u.partner_id
      WHERE m.room_id = $1
      ORDER BY m.created_at DESC LIMIT 60`, [roomId]);

    // 4. Simulate countUnread
    await q('countUnread', `SELECT COUNT(*) AS cnt FROM marketplace.marketplace_chat_message m WHERE m.room_id = $1 AND m.sender_id != $2 AND m.read_at IS NULL`, [roomId, 1]);

    // 5. Simulate createMessage(roomId, 1, 'test')
    const ins = await q('INSERT message', `INSERT INTO marketplace.marketplace_chat_message (room_id, sender_id, content) VALUES ($1, $2, $3) RETURNING id, uuid, created_at`, [roomId, 1, 'ping de diagnóstico']);
    if (ins && ins[0]) {
      await q('cleanup test message', `DELETE FROM marketplace.marketplace_chat_message WHERE id = $1`, [ins[0].id]);
    }
  }

  // 6. res_partner: does column "name" exist? (the join uses p.name)
  await q('res_partner has name?', `SELECT column_name FROM information_schema.columns WHERE table_schema='odoo_ref' AND table_name='res_partner' AND column_name IN ('name','partner_id') ORDER BY column_name`);

  await client.end();
})().catch((e) => { console.error(e); process.exit(1); });
