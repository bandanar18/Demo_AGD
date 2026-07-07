const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  database: 'agd_sidunea',
  user: 'agd_user',
  password: 'agd_password',
});

async function main() {
  await client.connect();

  console.log('\n=== marketplace_quotation columns ===');
  const q1 = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_schema = 'marketplace' AND table_name = 'marketplace_quotation' 
    ORDER BY ordinal_position
  `);
  q1.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

  console.log('\n=== Tables in marketplace schema ===');
  const q2 = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'marketplace' 
    ORDER BY table_name
  `);
  q2.rows.forEach(r => console.log(`  ${r.table_name}`));

  console.log('\n=== Tables in odoo_ref schema ===');
  const q3 = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'odoo_ref' 
    ORDER BY table_name
  `);
  q3.rows.forEach(r => console.log(`  ${r.table_name}`));

  await client.end();
}

main().catch(e => { console.error(e.message); process.exit(1); });
