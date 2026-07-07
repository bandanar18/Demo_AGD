const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const dbConfig = {
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  database: process.env.POSTGRES_DB || 'agd_sidunea',
  user: process.env.POSTGRES_USER || 'agd_user',
  password: process.env.POSTGRES_PASSWORD || 'agd_password',
};

async function run() {
  const client = new Client(dbConfig);
  try {
    console.log(`Connecting to database ${dbConfig.database} on ${dbConfig.host}...`);
    await client.connect();

    const migrationsDir = path.join(__dirname, '../../db/migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort((a, b) => a.localeCompare(b)); // Sort alphabetically so 001 runs before 002

    console.log(`Found ${files.length} migration files.`);

    // Crear tabla de historial si no existe
    await client.query(`
      CREATE TABLE IF NOT EXISTS migration_history (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    for (const file of files) {
      // Verificar si ya se aplicó
      const check = await client.query('SELECT id FROM migration_history WHERE filename = $1', [file]);
      if (check.rows.length > 0) {
        console.log(`Skipping ${file} (already applied).`);
        continue;
      }

      console.log(`Applying ${file}...`);
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');

      // Use a transaction for each file
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO migration_history (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
        console.log(`Successfully applied ${file}.`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`Error applying ${file}:`, err.message);
        process.exit(1);
      }
    }

    console.log('All migrations applied successfully.');
  } catch (err) {
    console.error('Migration script failed:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
