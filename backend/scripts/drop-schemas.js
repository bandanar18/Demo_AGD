const { Client } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const client = new Client({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  database: process.env.POSTGRES_DB || 'agd_sidunea',
  user: process.env.POSTGRES_USER || 'agd_user',
  password: process.env.POSTGRES_PASSWORD || 'agd_password',
});

async function run() {
  await client.connect();
  try {
    console.log("Dropping schemas...");
    await client.query("DROP SCHEMA IF EXISTS marketplace CASCADE;");
    await client.query("DROP SCHEMA IF EXISTS odoo_ref CASCADE;");
    await client.query("DROP TABLE IF EXISTS migration_history CASCADE;");
    console.log("Schemas dropped. Ready to apply migrations from scratch.");
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}
run();
