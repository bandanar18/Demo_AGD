/**
 * AGD Marketplace — Reset de datos demo
 * Ejecutar: node scripts/reset.js
 *
 * Vacía TODAS las tablas de negocio conservando:
 *   - odoo_ref.res_users          (usuarios y contraseñas)
 *   - odoo_ref.res_partner         (partners vinculados a usuarios)
 *   - odoo_ref.res_groups          (grupos / roles)
 *   - odoo_ref.res_groups_users_rel (asignaciones de rol)
 *   - odoo_ref.auth_refresh_token  (sesiones activas)
 *   - odoo_ref.ir_config_parameter (parámetros del sistema)
 *   - odoo_ref.ir_model_access     (reglas de acceso RBAC)
 *   - odoo_ref.ir_rule             (reglas de dominio RBAC)
 *   - marketplace.feature_flag     (flags de features)
 */

const { Client } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const DB = {
  host:     process.env.POSTGRES_HOST     || 'localhost',
  port:     parseInt(process.env.POSTGRES_PORT || '5432', 10),
  database: process.env.POSTGRES_DB       || 'agd_sidunea',
  user:     process.env.POSTGRES_USER     || 'agd_user',
  password: process.env.POSTGRES_PASSWORD || 'agd_password',
};

// Tablas odoo_ref que SÍ se limpian (catálogo de referencia, no auth)
const ODOO_REF_CLEAR = [
  'odoo_ref.product_category',
  'odoo_ref.product_template',
  'odoo_ref.uom_category',
  'odoo_ref.uom_uom',
];

// Tablas marketplace que se EXCLUYEN del borrado
const MARKETPLACE_KEEP = new Set(['feature_flag']);

async function reset() {
  const db = new Client(DB);
  await db.connect();
  console.log(`\n🔄  Conectado a ${DB.database}@${DB.host}\n`);

  try {
    await db.query('BEGIN');

    // ── 1. Obtener todas las tablas del esquema marketplace ───────────────────
    const { rows: mktTables } = await db.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'marketplace'
        AND table_type   = 'BASE TABLE'
      ORDER BY table_name
    `);

    const toTruncate = mktTables
      .map(r => r.table_name)
      .filter(t => !MARKETPLACE_KEEP.has(t))
      .map(t => `marketplace.${t}`);

    // ── 2. Agregar tablas odoo_ref de catálogo ────────────────────────────────
    const allTables = [...toTruncate, ...ODOO_REF_CLEAR];

    if (allTables.length === 0) {
      console.log('⚠️  No se encontraron tablas para limpiar.');
      await db.query('ROLLBACK');
      return;
    }

    // ── 3. TRUNCATE en un solo comando (CASCADE maneja FKs entre ellas) ───────
    const tableList = allTables.join(', ');
    console.log(`🗑️  Limpiando ${allTables.length} tablas:\n`);
    allTables.forEach(t => console.log(`     - ${t}`));

    await db.query(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);

    await db.query('COMMIT');

    console.log('\n✅  Base de datos limpia.');
    console.log('    Conservado: res_users, res_partner, res_groups, auth_refresh_token, ir_*, feature_flag\n');
    console.log('    Próximo paso: node scripts/seed.js\n');

  } catch (err) {
    await db.query('ROLLBACK');
    console.error('\n❌  Error — ROLLBACK aplicado:', err.message);
    console.error(err);
    process.exit(1);
  } finally {
    await db.end();
  }
}

reset();
