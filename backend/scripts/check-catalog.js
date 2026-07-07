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
    const res = await client.query("SELECT * FROM marketplace.marketplace_catalog LIMIT 5");
    console.log("Catalog count:", res.rowCount);
    if (res.rowCount > 0) {
      console.log(res.rows);
    }
  } catch (err) {
    console.error(err.message);
  } finally {
    await client.end();
  }
}
run();
