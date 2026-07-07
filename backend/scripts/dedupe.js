/**
 * AGD Marketplace — Limpieza de duplicados del seed
 * Ejecutar: node scripts/dedupe.js
 *
 * Elimina filas duplicadas (producto de correr el seed varias veces) en las
 * tablas que NO tienen una clave única natural. Conserva el registro de menor
 * id de cada grupo de negocio. Repunta las FKs de UoM antes de borrar UoMs.
 */

const { Client } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const DB = {
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  database: process.env.POSTGRES_DB || 'agd_sidunea',
  user: process.env.POSTGRES_USER || 'agd_user',
  password: process.env.POSTGRES_PASSWORD || 'agd_password',
};

async function dedupe() {
  const db = new Client(DB);
  await db.connect();
  console.log(`\n🧹  Conectado a ${DB.database}@${DB.host}\n`);

  try {
    await db.query('BEGIN');

    // ── 1a. Categorías de UoM: repuntar uom_uom a la categoría canónica (menor id por nombre) ──
    console.log('1a. Deduplicando categorías de UoM...');
    await db.query(`
      WITH canon AS (
        SELECT id, name, MIN(id) OVER (PARTITION BY name) AS keep_id
        FROM odoo_ref.uom_category
      )
      UPDATE odoo_ref.uom_uom u
      SET category_id = c.keep_id
      FROM canon c
      WHERE u.category_id = c.id AND c.id <> c.keep_id
    `);
    const catDel = await db.query(`
      DELETE FROM odoo_ref.uom_category c
      WHERE c.id <> (
        SELECT MIN(c2.id) FROM odoo_ref.uom_category c2 WHERE c2.name = c.name
      )
    `);
    console.log('   ✓ categorías UoM duplicadas eliminadas:', catDel.rowCount);

    // ── 1b. UoMs: repuntar service_rate al UoM canónico (menor id por nombre+categoría) ──
    console.log('1b. Deduplicando UoMs...');
    await db.query(`
      WITH canon AS (
        SELECT id, category_id, name,
               MIN(id) OVER (PARTITION BY name, category_id) AS keep_id
        FROM odoo_ref.uom_uom
      )
      UPDATE marketplace.marketplace_service_rate sr
      SET uom_id = c.keep_id
      FROM canon c
      WHERE sr.uom_id = c.id AND c.id <> c.keep_id
    `);
    // borrar UoMs no canónicas
    const uomDel = await db.query(`
      DELETE FROM odoo_ref.uom_uom u
      WHERE u.id <> (
        SELECT MIN(u2.id) FROM odoo_ref.uom_uom u2
        WHERE u2.name = u.name AND u2.category_id = u.category_id
      )
    `);
    console.log('   ✓ UoMs duplicadas eliminadas:', uomDel.rowCount);

    // ── 2. Tarifas: dedup por (service_id, uom_id, price) ──
    console.log('2. Deduplicando tarifas...');
    const rateDel = await db.query(`
      DELETE FROM marketplace.marketplace_service_rate sr
      WHERE sr.id <> (
        SELECT MIN(sr2.id) FROM marketplace.marketplace_service_rate sr2
        WHERE sr2.service_id = sr.service_id
          AND sr2.uom_id IS NOT DISTINCT FROM sr.uom_id
          AND sr2.price = sr.price
      )
    `);
    console.log('   ✓ tarifas duplicadas eliminadas:', rateDel.rowCount);

    // ── 3. Eventos de timeline: dedup por (case_id, title, occurred_at) ──
    console.log('3. Deduplicando eventos de timeline...');
    const evDel = await db.query(`
      DELETE FROM marketplace.marketplace_case_timeline_events e
      WHERE e.id <> (
        SELECT MIN(e2.id) FROM marketplace.marketplace_case_timeline_events e2
        WHERE e2.case_id = e.case_id AND e2.title = e.title
          AND e2.occurred_at = e.occurred_at
      )
    `);
    console.log('   ✓ eventos duplicados eliminados:', evDel.rowCount);

    // ── 4. Inventario: dedup por (import_operation_id, item_reference, location_id) ──
    console.log('4. Deduplicando inventario...');
    const invDel = await db.query(`
      DELETE FROM marketplace.marketplace_agd_inventory i
      WHERE i.id <> (
        SELECT MIN(i2.id) FROM marketplace.marketplace_agd_inventory i2
        WHERE i2.import_operation_id IS NOT DISTINCT FROM i.import_operation_id
          AND i2.item_reference IS NOT DISTINCT FROM i.item_reference
          AND i2.location_id IS NOT DISTINCT FROM i.location_id
      )
    `);
    console.log('   ✓ inventario duplicado eliminado:', invDel.rowCount);

    // ── 5. SIDUNEA: dedup por (import_operation_id, reference_type, reference_number) ──
    console.log('5. Deduplicando referencias SIDUNEA...');
    const sidDel = await db.query(`
      DELETE FROM marketplace.marketplace_sidunea_reference s
      WHERE s.id <> (
        SELECT MIN(s2.id) FROM marketplace.marketplace_sidunea_reference s2
        WHERE s2.import_operation_id IS NOT DISTINCT FROM s.import_operation_id
          AND s2.reference_type = s.reference_type
          AND s2.reference_number IS NOT DISTINCT FROM s.reference_number
      )
    `);
    console.log('   ✓ refs SIDUNEA duplicadas eliminadas:', sidDel.rowCount);

    // ── 6. Alertas de riesgo: dedup por (operation_id, rule_code) ──
    console.log('6. Deduplicando alertas de riesgo...');
    const alDel = await db.query(`
      DELETE FROM marketplace.marketplace_risk_alert a
      WHERE a.id <> (
        SELECT MIN(a2.id) FROM marketplace.marketplace_risk_alert a2
        WHERE a2.operation_id = a.operation_id AND a2.rule_code = a.rule_code
      )
    `);
    console.log('   ✓ alertas duplicadas eliminadas:', alDel.rowCount);

    // ── 7. Facturas: dedup por invoice_number ──
    console.log('7. Deduplicando facturas...');
    const invoiceDel = await db.query(`
      DELETE FROM marketplace.marketplace_invoice_reference f
      WHERE f.id <> (
        SELECT MIN(f2.id) FROM marketplace.marketplace_invoice_reference f2
        WHERE f2.invoice_number IS NOT DISTINCT FROM f.invoice_number
      )
    `);
    console.log('   ✓ facturas duplicadas eliminadas:', invoiceDel.rowCount);

    await db.query('COMMIT');
    console.log('\n✅  Deduplicación completada.\n');
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('\n❌  Deduplicación falló:', err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    await db.end();
  }
}

dedupe();
