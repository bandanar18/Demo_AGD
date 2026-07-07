/**
 * AGD Marketplace — Seed de datos demo
 * Ejecutar: node scripts/seed.js
 *
 * Idempotente: usa ON CONFLICT DO NOTHING + INSERT OR GET en cada bloque.
 * Conecta con las variables de .env del backend.
 */

const bcrypt = require('bcrypt');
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

// ─── helpers ────────────────────────────────────────────────────────────────

/** SELECT first, INSERT only if absent. Works without a unique constraint. */
async function insertOrGet(db, schema_table, unique_col, unique_val, cols, vals) {
  const sel = await db.query(
    `SELECT id FROM ${schema_table} WHERE ${unique_col} = $1`,
    [unique_val],
  );
  if (sel.rows.length) return sel.rows[0].id;

  const names = cols.join(', ');
  const placeholders = vals.map((_, i) => `$${i + 1}`).join(', ');
  const ins = await db.query(
    `INSERT INTO ${schema_table} (${names}) VALUES (${placeholders}) RETURNING id`,
    vals,
  );
  return ins.rows[0]?.id ?? null;
}

async function exec(db, sql, params = []) {
  await db.query(sql, params);
}

// ─── main ────────────────────────────────────────────────────────────────────

async function seed() {
  const db = new Client(DB);
  await db.connect();
  console.log(`\n🌱  Conectado a ${DB.database}@${DB.host}\n`);

  try {
    await db.query('BEGIN');

    // ────────────────────────────────────────────────────────────────────────
    // 0. USUARIOS EXISTENTES — capturar IDs
    // ────────────────────────────────────────────────────────────────────────
    console.log('0. Capturando usuarios existentes...');

    const usersRes = await db.query(`
      SELECT u.id AS uid, u.login, u.partner_id AS pid,
             p.name AS pname
      FROM   odoo_ref.res_users u
      JOIN   odoo_ref.res_partner p ON p.id = u.partner_id
      WHERE  u.login IN (
        'cliente@demo.com', 'agente@agd.com', 'aduana@agd.com',
        'romana@agd.com',   'riesgos@agd.com', 'admin@agd.com'
      )
    `);

    const byLogin = {};
    for (const r of usersRes.rows) {
      byLogin[r.login] = { uid: r.uid, pid: r.pid, name: r.pname };
    }

    // Si no existen creamos los usuarios base
    const PASS = await bcrypt.hash('demo123', 10);

    async function ensureUser(login, name, role_hint) {
      if (byLogin[login]) return byLogin[login];

      const pId = await insertOrGet(
        db, 'odoo_ref.res_partner', 'email', login,
        ['company_type', 'name', 'email', 'country_code', 'active'],
        ['person', name, login, 'VE', true],
      );

      const uId = await insertOrGet(
        db, 'odoo_ref.res_users', 'login', login,
        ['partner_id', 'login', 'password_hash', 'active', 'timezone', 'language_code'],
        [pId, login, PASS, true, 'America/Caracas', 'es_VE'],
      );

      byLogin[login] = { uid: uId, pid: pId, name };
      return byLogin[login];
    }

    await ensureUser('cliente@demo.com',  'Cliente Demo',        'client');
    await ensureUser('agente@agd.com',    'Agente AGD',          'agd_agent');
    await ensureUser('aduana@agd.com',    'Agente Aduanal Demo', 'customs_agent');
    await ensureUser('romana@agd.com',    'Romana Supervisora',  'warehouse');
    await ensureUser('riesgos@agd.com',   'Analista de Riesgos', 'risk');
    await ensureUser('admin@agd.com',     'Administrador AGD',   'admin');
    await ensureUser('transporte@agd.com', 'Coordinador de Flota', 'carrier');

    const uClient   = byLogin['cliente@demo.com'];
    const uAgente   = byLogin['agente@agd.com'];
    const uAduana   = byLogin['aduana@agd.com'];
    const uRomana   = byLogin['romana@agd.com'];
    const uRiesgos  = byLogin['riesgos@agd.com'];
    const uAdmin    = byLogin['admin@agd.com'];
    const uCarrier  = byLogin['transporte@agd.com'];

    console.log('   ✓ usuarios:', Object.keys(byLogin).length);

    // ────────────────────────────────────────────────────────────────────────
    // 1. GRUPOS / ROLES
    // ────────────────────────────────────────────────────────────────────────
    console.log('1. Grupos de acceso...');

    const groups = [
      { name: 'public.client',             category: 'Marketplace', description: 'Cliente importador/exportador' },
      { name: 'public.admin',              category: 'Marketplace', description: 'Administrador del sistema' },
      { name: 'public.customs_agent',      category: 'Marketplace', description: 'Agente Aduanal' },
      { name: 'public.warehouse_operator', category: 'Marketplace', description: 'Operador de Almacén AGD' },
      { name: 'public.agd_agent',          category: 'Marketplace', description: 'Agente Operativo AGD' },
      { name: 'public.compliance_officer', category: 'Marketplace', description: 'Oficial de Cumplimiento / Riesgos' },
      { name: 'public.carrier',            category: 'Marketplace', description: 'Transportista / Operador de Flota' },
    ];

    const groupIds = {};
    for (const g of groups) {
      const gid = await insertOrGet(
        db, 'odoo_ref.res_groups', 'name', g.name,
        ['name', 'category', 'description', 'active'],
        [g.name, g.category, g.description, true],
      );
      groupIds[g.name] = gid;
    }
    console.log('   ✓ grupos:', Object.keys(groupIds).length);

    // Asignar grupos a usuarios
    const assignments = [
      { gname: 'public.client',             uid: uClient.uid },
      { gname: 'public.admin',              uid: uAdmin.uid },
      { gname: 'public.customs_agent',      uid: uAduana.uid },
      { gname: 'public.warehouse_operator', uid: uRomana.uid },
      { gname: 'public.agd_agent',          uid: uAgente.uid },
      { gname: 'public.compliance_officer', uid: uRiesgos.uid },
      { gname: 'public.carrier',            uid: uCarrier.uid },
    ];

    for (const a of assignments) {
      await exec(db,
        `INSERT INTO odoo_ref.res_groups_users_rel (group_id, user_id)
         VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [groupIds[a.gname], a.uid],
      );
    }
    console.log('   ✓ asignaciones de grupo completadas');

    // ────────────────────────────────────────────────────────────────────────
    // 2. PARTNERS ADICIONALES — empresas proveedoras
    // ────────────────────────────────────────────────────────────────────────
    console.log('2. Partners de empresas proveedoras...');

    async function ensureCompany(email, name, vat, phone, city) {
      return insertOrGet(
        db, 'odoo_ref.res_partner', 'email', email,
        ['company_type', 'name', 'email', 'vat', 'phone', 'city', 'country_code', 'active'],
        ['company', name, email, vat, phone, city, 'VE', true],
      );
    }

    const pidAGD      = await ensureCompany('info@agd.com.ve',       'AGD Servicios Logísticos S.A.',       'J-31456789-0', '+58 212 555-0100', 'La Guaira');
    const pidAduana   = await ensureCompany('ops@aduanaexpress.com',  'Aduana Express C.A.',                 'J-31234567-0', '+58 212 555-0200', 'Caracas');
    const pidCarrier  = await ensureCompany('flota@transpetrol.com',  'Transpetrol Venezuela C.A.',          'J-31345678-0', '+58 241 555-0300', 'Valencia');
    const pidShipping = await ensureCompany('ve@maerskline.com',      'Maersk Line Venezuela S.A.',          'J-31567890-0', '+58 212 555-0400', 'La Guaira');
    const pidPort     = await ensureCompany('ops@puertolaguaira.com', 'Puerto La Guaira Operaciones C.A.',   'J-31678901-0', '+58 212 555-0500', 'La Guaira');

    // Empresas cliente adicionales
    const pidClienteCorp  = await ensureCompany('ventas@importcorp.com',   'Importadora Venezolana Corp C.A.',  'J-29876543-0', '+58 212 555-0600', 'Caracas');
    const pidPetroquimica = await ensureCompany('logistica@petroquim.com', 'Petroquímica Nacional S.A.',        'J-29765432-0', '+58 245 555-0700', 'Puerto Ordaz');

    console.log('   ✓ partners empresariales listos');

    // ────────────────────────────────────────────────────────────────────────
    // 3. UoM CATEGORIES + UoMs
    // ────────────────────────────────────────────────────────────────────────
    console.log('3. Unidades de Medida...');

    // SELECT-primero: estas tablas no tienen unique constraint en (name),
    // así que ON CONFLICT no deduplica. Hay que verificar existencia a mano.
    async function ensureUomCat(name) {
      const s = await db.query(`SELECT id FROM odoo_ref.uom_category WHERE name=$1 ORDER BY id LIMIT 1`, [name]);
      if (s.rows.length) return s.rows[0].id;
      const r = await db.query(
        `INSERT INTO odoo_ref.uom_category (name, active) VALUES ($1, true) RETURNING id`,
        [name],
      );
      return r.rows[0].id;
    }

    async function ensureUom(catId, name, uom_type, factor) {
      const s = await db.query(
        `SELECT id FROM odoo_ref.uom_uom WHERE name=$1 AND category_id=$2 ORDER BY id LIMIT 1`, [name, catId],
      );
      if (s.rows.length) return s.rows[0].id;
      const r = await db.query(
        `INSERT INTO odoo_ref.uom_uom (category_id, name, uom_type, factor, rounding, active)
         VALUES ($1, $2, $3, $4, 0.01, true) RETURNING id`,
        [catId, name, uom_type, factor],
      );
      return r.rows[0].id;
    }

    const catTiempo   = await ensureUomCat('Tiempo');
    const catMasa     = await ensureUomCat('Masa');
    const catVolumen  = await ensureUomCat('Volumen');
    const catUnidades = await ensureUomCat('Unidades');
    const catDist     = await ensureUomCat('Distancia');

    const uomDia  = await ensureUom(catTiempo,   'Día',              'reference', 1);
    const uomSem  = await ensureUom(catTiempo,   'Semana',           'bigger',    7);
    const uomHora = await ensureUom(catTiempo,   'Hora',             'smaller',  0.04167);
    const uomKg   = await ensureUom(catMasa,     'Kilogramo',        'reference', 1);
    const uomTon  = await ensureUom(catMasa,     'Tonelada',         'bigger',    1000);
    const uomM3   = await ensureUom(catVolumen,  'Metro Cúbico',     'reference', 1);
    const uomUnd  = await ensureUom(catUnidades, 'Unidad',           'reference', 1);
    const uomC20  = await ensureUom(catUnidades, 'Contenedor 20ft',  'bigger',    1);
    const uomC40  = await ensureUom(catUnidades, 'Contenedor 40ft',  'bigger',    2);
    const uomTEU  = await ensureUom(catUnidades, 'TEU',              'reference', 1);
    const uomKm   = await ensureUom(catDist,     'Kilómetro',        'reference', 1);

    console.log('   ✓ UoMs listos');

    // ────────────────────────────────────────────────────────────────────────
    // 4. CATEGORÍAS DE SERVICIOS
    // ────────────────────────────────────────────────────────────────────────
    console.log('4. Categorías de servicios...');

    const cats = [
      { slug: 'almacenaje-agd',           name: 'Almacenaje AGD',             code: 'ALM', sort: 1, desc: 'Almacenaje especializado en recintos AGD' },
      { slug: 'transporte-terrestre',     name: 'Transporte Terrestre',        code: 'TRN', sort: 2, desc: 'Transporte nacional e internacional de carga' },
      { slug: 'gestion-aduanal',          name: 'Gestión Aduanal',             code: 'ADU', sort: 3, desc: 'Servicios de despacho y asesoría aduanal' },
      { slug: 'operaciones-portuarias',   name: 'Operaciones Portuarias',      code: 'POR', sort: 4, desc: 'Manejo de carga en Puerto La Guaira' },
      { slug: 'servicios-auxiliares',     name: 'Servicios Auxiliares',        code: 'AUX', sort: 5, desc: 'Embalaje, pesaje y servicios complementarios' },
      { slug: 'seguros-garantias',        name: 'Seguros y Garantías',         code: 'SEG', sort: 6, desc: 'Coberturas de seguros para carga internacional' },
    ];

    const catIds = {};
    for (const c of cats) {
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_service_category
          (uuid, name, slug, code, sort_order, description, active)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, true)
        ON CONFLICT (slug) DO NOTHING RETURNING id
      `, [c.name, c.slug, c.code, c.sort, c.desc]);

      let id;
      if (r.rows.length) {
        id = r.rows[0].id;
      } else {
        const s = await db.query(
          `SELECT id FROM marketplace.marketplace_service_category WHERE slug=$1`, [c.slug],
        );
        id = s.rows[0].id;
      }
      catIds[c.code] = id;
    }
    console.log('   ✓ categorías:', Object.keys(catIds).length);

    // ────────────────────────────────────────────────────────────────────────
    // 5. PROVEEDORES
    // ────────────────────────────────────────────────────────────────────────
    console.log('5. Proveedores...');

    async function ensureProvider(partnerPid, slug, type, legal_name, trade_name, tax_id, rating_avg, rating_cnt) {
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_provider
          (uuid, partner_id, provider_type, legal_name, trade_name, tax_id,
           slug, status, rating_average, rating_count, active, metadata)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, 'verified', $7, $8, true, '{}')
        ON CONFLICT (slug) DO UPDATE SET partner_id = EXCLUDED.partner_id RETURNING id
      `, [partnerPid, type, legal_name, trade_name, tax_id, slug, rating_avg, rating_cnt]);

      if (r.rows.length) return r.rows[0].id;
      const s = await db.query(
        `SELECT id FROM marketplace.marketplace_provider WHERE slug=$1`, [slug],
      );
      return s.rows[0].id;
    }

    // El proveedor AGD se vincula al partner del operador de almacén (romana@agd.com)
    // para que el WMS (que resuelve proveedor por partner del usuario) muestre sus datos.
    const provAGD      = await ensureProvider(uRomana.pid,  'agd-sa',               'agd',          'AGD Servicios Logísticos S.A.',     'AGD',                    'J-31456789-0', '4.9', 312);
    const provAduana   = await ensureProvider(pidAduana,   'aduana-express',        'customs_agent','Aduana Express C.A.',               'Aduana Express',         'J-31234567-0', '4.7', 198);
    // Carrier vinculado al partner del usuario transportista (transporte@agd.com)
    // para que el flujo TOS (vehículos, choferes, citas) sea visible para ese rol.
    const provCarrier  = await ensureProvider(uCarrier.pid,  'transpetrol-ve',        'carrier',      'Transpetrol Venezuela C.A.',        'Transpetrol',            'J-31345678-0', '4.5', 143);
    const provShipping = await ensureProvider(pidShipping, 'maersk-ve',             'shipping_line','Maersk Line Venezuela S.A.',        'Maersk',                 'J-31567890-0', '4.8', 267);
    const provPort     = await ensureProvider(pidPort,     'puerto-laguaira-ops',   'port_operator','Puerto La Guaira Operaciones C.A.', 'PLG Ops',                'J-31678901-0', '4.6', 89);

    console.log('   ✓ proveedores listos');

    // ────────────────────────────────────────────────────────────────────────
    // 6. PERFILES DE PROVEEDOR
    // ────────────────────────────────────────────────────────────────────────
    console.log('6. Perfiles de proveedor...');

    async function ensureProfile(providerId, headline, description, tags) {
      await db.query(`
        INSERT INTO marketplace.marketplace_provider_profile
          (uuid, provider_id, headline, description,
           coverage_zones, operating_hours, certifications, tags, published, active)
        VALUES (gen_random_uuid(), $1, $2, $3,
                '["Venezuela","Caribe"]'::jsonb,
                '{"lun-vie":"08:00-17:00","sab":"08:00-12:00"}'::jsonb,
                '["ISO 9001","BASC"]'::jsonb, $4::jsonb, true, true)
        ON CONFLICT (provider_id) DO NOTHING
      `, [providerId, headline, description, JSON.stringify(tags)]);
    }

    await ensureProfile(provAGD,
      'Operador logístico líder de Venezuela con +30 años de experiencia',
      'AGD ofrece soluciones integrales de logística internacional: almacenaje en zonas aduaneras, despacho de importaciones y exportaciones, y servicios portuarios en La Guaira y Puerto Cabello.',
      ['Almacenaje', 'Zona Franca', 'WMS', 'Logística Internacional'],
    );

    await ensureProfile(provAduana,
      'Agencia aduanal certificada con cobertura nacional y 15 años de experiencia',
      'Aduana Express C.A. gestiona declaraciones de importación y exportación, asesoría arancelaria y coordinación con SENIAT para todo tipo de mercancía.',
      ['Importación', 'Exportación', 'SENIAT', 'Canal Verde', 'Canal Rojo'],
    );

    await ensureProfile(provCarrier,
      'Flota de carga pesada especializada en contenedores ISO con seguimiento GPS',
      'Transpetrol Venezuela opera una flota de más de 50 vehículos de carga, especializados en contenedores ISO y carga general. Servicio puerta a puerta en todo el territorio nacional.',
      ['Contenedores', 'Nacional', 'GPS', 'Carga Pesada'],
    );

    await ensureProfile(provShipping,
      'Naviera global con servicio regular a más de 130 países',
      'Maersk Line Venezuela es el agente local de la mayor naviera del mundo, ofreciendo servicios de transporte marítimo regular a más de 130 países, con salidas semanales desde La Guaira.',
      ['FCL', 'LCL', 'Marítimo', 'Exportación', 'Importación'],
    );

    await ensureProfile(provPort,
      'Operador portuario especializado con más de 200,000 TEUs anuales en La Guaira',
      'PLG Ops maneja más de 200,000 TEUs anuales con equipos modernos de grúas pórtico y reach stackers. Ofrecemos servicio de carga/descarga, inspección y almacenamiento temporal.',
      ['Puerto', 'Contenedores', 'Grúas', 'La Guaira'],
    );

    console.log('   ✓ perfiles listos');

    // ────────────────────────────────────────────────────────────────────────
    // 7. SERVICIOS LOGÍSTICOS
    // ────────────────────────────────────────────────────────────────────────
    console.log('7. Servicios logísticos...');

    const services = [
      // AGD — Almacenaje
      {
        provider: provAGD, cat: catIds['ALM'],
        code: 'ALM-001', name: 'Almacenaje en Bodega Seca',
        slug: 'almacenaje-bodega-seca',
        desc: 'Almacenaje de mercancía general en bodega seca bajo custodia aduanera AGD. Capacidad de 15.000 m². Incluye control de inventario digital, seguridad 24/7 y reporte diario de stock.',
        scope: { regimen: 'Temporal', temperatura: 'Ambiente', categoria_mercancias: 'General' },
        sla: 480, req_sid: false, req_doc: true,
        rates: [
          { uom: uomDia, price: '2.50',  ccy: 'USD', desc: 'Tarifa diaria por m²' },
          { uom: uomM3,  price: '45.00', ccy: 'USD', desc: 'Tarifa mensual por m³' },
        ],
      },
      {
        provider: provAGD, cat: catIds['ALM'],
        code: 'ALM-002', name: 'Almacenaje de Contenedores',
        slug: 'almacenaje-contenedores',
        desc: 'Almacenaje de contenedores ISO 20ft y 40ft en patio techado y al aire libre. Capacidad para 800 TEU. Incluye pesaje y precinto.',
        scope: { regimen: 'Temporal', tipos_contenedor: '20ft, 40ft, 45ft', capacidad_teu: 800 },
        sla: 240, req_sid: true, req_doc: true,
        rates: [
          { uom: uomC20, price: '8.00',  ccy: 'USD', desc: 'Contenedor 20ft por día' },
          { uom: uomC40, price: '14.00', ccy: 'USD', desc: 'Contenedor 40ft por día' },
        ],
      },
      {
        provider: provAGD, cat: catIds['ALM'],
        code: 'ALM-003', name: 'Gestión de Inventario WMS',
        slug: 'gestion-inventario-wms',
        desc: 'Servicio de control y gestión de inventario en tiempo real mediante WMS. Incluye recepción, ubicación, picking y despacho con trazabilidad completa.',
        scope: { sistema: 'WMS AGD 2.0', cobertura: 'Nacional', integraciones: 'ERP, API REST' },
        sla: 120, req_sid: false, req_doc: false,
        rates: [
          { uom: uomUnd, price: '0.35', ccy: 'USD', desc: 'Por movimiento de SKU' },
          { uom: uomSem, price: '280.00', ccy: 'USD', desc: 'Fee semanal gestión' },
        ],
      },
      // Aduana Express — Aduanal
      {
        provider: provAduana, cat: catIds['ADU'],
        code: 'ADU-001', name: 'Declaración de Importación',
        slug: 'declaracion-importacion',
        desc: 'Gestión completa de declaración de importación ante SENIAT: análisis arancelario, preparación del DUA, coordinación con aforo y liberación de mercancía.',
        scope: { tipos_regimen: 'Definitiva, Temporal, Tránsito', alcance: 'Puerto - Destino' },
        sla: 2880, req_sid: true, req_doc: true,
        rates: [
          { uom: uomUnd, price: '350.00', ccy: 'USD', desc: 'Por declaración (DUA)' },
          { uom: uomTon, price: '4.50',   ccy: 'USD', desc: 'Por tonelada adicional' },
        ],
      },
      {
        provider: provAduana, cat: catIds['ADU'],
        code: 'ADU-002', name: 'Declaración de Exportación',
        slug: 'declaracion-exportacion',
        desc: 'Gestión de exportaciones: certificados de origen, CADIVI/FONDEN si aplica, coordinación con SENIAT y naviera para confirmación de embarque.',
        scope: { tipos_regimen: 'Definitiva, Temporal', documentos: 'Factura, Packing List, BL' },
        sla: 2880, req_sid: true, req_doc: true,
        rates: [
          { uom: uomUnd, price: '300.00', ccy: 'USD', desc: 'Por declaración de exportación' },
        ],
      },
      {
        provider: provAduana, cat: catIds['ADU'],
        code: 'ADU-003', name: 'Gestión de Aforo y Reconocimiento',
        slug: 'gestion-aforo',
        desc: 'Coordinación y acompañamiento durante el proceso de aforo físico/documental ante el SENIAT. Incluye presentación de declaración de verificación previa.',
        scope: { modalidades: 'Documental, Físico, No intrusivo', cobertura: 'Puerto La Guaira, Puerto Cabello' },
        sla: 1440, req_sid: true, req_doc: true,
        rates: [
          { uom: uomHora, price: '85.00', ccy: 'USD', desc: 'Por hora de gestión' },
          { uom: uomUnd,  price: '200.00', ccy: 'USD', desc: 'Fee fijo por expediente' },
        ],
      },
      {
        provider: provAduana, cat: catIds['ADU'],
        code: 'ADU-004', name: 'Asesoría Arancelaria',
        slug: 'asesoria-arancelaria',
        desc: 'Clasificación arancelaria de mercancías, revisión de licencias de importación, análisis de certificados fitosanitarios y zoosanitarios.',
        scope: { alcance: 'Arancel Nacional, SIDUNEA World', entregables: 'Informe clasificatorio, Código HS' },
        sla: 480, req_sid: false, req_doc: false,
        rates: [
          { uom: uomHora, price: '65.00', ccy: 'USD', desc: 'Por hora de consultoría' },
          { uom: uomUnd,  price: '120.00', ccy: 'USD', desc: 'Por código HS clasificado' },
        ],
      },
      // Transpetrol — Transporte
      {
        provider: provCarrier, cat: catIds['TRN'],
        code: 'TRN-001', name: 'Transporte de Contenedores',
        slug: 'transporte-contenedores',
        desc: 'Transporte terrestre de contenedores ISO desde/hacia puertos venezolanos. Flota de plataformas y góndolas. Seguimiento GPS en tiempo real.',
        scope: { tipos_contenedor: '20ft, 40ft', cobertura: 'Nacional', seguimiento: 'GPS + App móvil' },
        sla: 720, req_sid: false, req_doc: true,
        rates: [
          { uom: uomKm,  price: '2.80', ccy: 'USD', desc: 'Por km recorrido (contenedor 20ft)' },
          { uom: uomC40, price: '420.00', ccy: 'USD', desc: 'Tarifa plana La Guaira - Caracas (40ft)' },
        ],
      },
      {
        provider: provCarrier, cat: catIds['TRN'],
        code: 'TRN-002', name: 'Transporte de Carga General',
        slug: 'transporte-carga-general',
        desc: 'Transporte de carga general y pallets en camiones de 3/4 de tonelada, 5 ton, 10 ton y 20 ton. Cobertura en todo el territorio nacional.',
        scope: { capacidades: '750kg, 5t, 10t, 20t', cobertura: 'Nacional', seguro: 'Incluido hasta USD 50,000' },
        sla: 480, req_sid: false, req_doc: false,
        rates: [
          { uom: uomKm,  price: '1.20', ccy: 'USD', desc: 'Por km (camión 5 ton)' },
          { uom: uomTon,  price: '35.00', ccy: 'USD', desc: 'Por tonelada transportada' },
        ],
      },
      // Maersk — Naviera
      {
        provider: provShipping, cat: catIds['POR'],
        code: 'MAR-001', name: 'Flete Marítimo FCL',
        slug: 'flete-maritimo-fcl',
        desc: 'Servicio de flete FCL (Full Container Load) en rutas regulares desde/hacia Venezuela. Salidas semanales con escala en Colombia, Panamá y Miami.',
        scope: { tipos: 'FCL 20ft, FCL 40ft, FCL High Cube', rutas: 'Venezuela - Miami, Venezuela - Rotterdam, Venezuela - Shanghai' },
        sla: 43200, req_sid: true, req_doc: true,
        rates: [
          { uom: uomC20, price: '1850.00', ccy: 'USD', desc: 'Flete FCL 20ft (La Guaira - Miami)' },
          { uom: uomC40, price: '2900.00', ccy: 'USD', desc: 'Flete FCL 40ft (La Guaira - Miami)' },
        ],
      },
      {
        provider: provShipping, cat: catIds['POR'],
        code: 'MAR-002', name: 'Flete Marítimo LCL',
        slug: 'flete-maritimo-lcl',
        desc: 'Consolidación y flete de carga fraccionada (Less Container Load). Ideal para embarques menores a 15m³. Consolidación en bodega Maersk La Guaira.',
        scope: { min_carga: '0.5 CBM', max_carga: '15 CBM', puertos_destino: 'Miami, Colón, Barcelona' },
        sla: 43200, req_sid: true, req_doc: true,
        rates: [
          { uom: uomM3, price: '120.00', ccy: 'USD', desc: 'Por CBM (LCL La Guaira - Miami)' },
        ],
      },
      // Puerto La Guaira — Portuario
      {
        provider: provPort, cat: catIds['POR'],
        code: 'POR-001', name: 'Carga y Descarga de Contenedores',
        slug: 'carga-descarga-contenedores',
        desc: 'Servicio completo de carga y descarga de contenedores en Puerto La Guaira. Equipos de última generación: grúas pórtico, reach stackers y stackers eléctricos.',
        scope: { capacidad_diaria: '1200 movimientos', equipos: 'Grúas pórtico, RTG, Reach Stacker', certificacion: 'ISO 28000' },
        sla: 240, req_sid: false, req_doc: true,
        rates: [
          { uom: uomC20, price: '180.00', ccy: 'USD', desc: 'Movimiento contenedor 20ft' },
          { uom: uomC40, price: '280.00', ccy: 'USD', desc: 'Movimiento contenedor 40ft' },
        ],
      },
      {
        provider: provPort, cat: catIds['AUX'],
        code: 'POR-002', name: 'Pesaje y Precinto en Puerto',
        slug: 'pesaje-precinto-puerto',
        desc: 'Pesaje certificado de contenedores (VGM - Verified Gross Mass) y aplicación de precintos de seguridad. Certificado emitido en < 2 horas.',
        scope: { certificacion: 'SOLAS VGM', tipos_precinto: 'Cable acero, Barril, Bolt' },
        sla: 120, req_sid: false, req_doc: false,
        rates: [
          { uom: uomUnd, price: '45.00', ccy: 'USD', desc: 'Por contenedor (pesaje + precinto)' },
        ],
      },
      // AGD — Servicios Auxiliares
      {
        provider: provAGD, cat: catIds['AUX'],
        code: 'AUX-001', name: 'Embalaje y Paletización',
        slug: 'embalaje-paletizacion',
        desc: 'Servicio de embalaje industrial, strapping, paletización y stretch-wrap. Cumplimiento de normas ISPM-15 para madera de embalaje.',
        scope: { normas: 'ISPM-15, ISTA 2A', materiales: 'Pallet EUR, Cajas OCC, Strapping, Stretch' },
        sla: 480, req_sid: false, req_doc: false,
        rates: [
          { uom: uomUnd, price: '12.00', ccy: 'USD', desc: 'Por pallet preparado' },
          { uom: uomKg,  price: '0.08',  ccy: 'USD', desc: 'Por kg embalado' },
        ],
      },
    ];

    const svcIds = {};
    for (const s of services) {
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_logistics_service
          (uuid, provider_id, category_id, code, name, slug, description,
           service_scope, sla_minutes, requires_sidunea_reference,
           requires_documents, published, active)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6,
                $7::jsonb, $8, $9, $10, true, true)
        ON CONFLICT (code) DO NOTHING RETURNING id
      `, [s.provider, s.cat, s.code, s.name, s.slug, s.desc,
          JSON.stringify(s.scope), s.sla, s.req_sid, s.req_doc]);

      let sid;
      if (r.rows.length) {
        sid = r.rows[0].id;
      } else {
        const sel = await db.query(
          `SELECT id FROM marketplace.marketplace_logistics_service WHERE code=$1`, [s.code],
        );
        sid = sel.rows[0].id;
      }
      svcIds[s.code] = sid;

      // Rates — SELECT-primero por (service_id, uom_id, price); sin unique constraint
      for (const rate of s.rates) {
        const ex = await db.query(
          `SELECT id FROM marketplace.marketplace_service_rate
           WHERE service_id=$1 AND uom_id IS NOT DISTINCT FROM $2 AND price=$3 LIMIT 1`,
          [sid, rate.uom, rate.price],
        );
        if (ex.rows.length) continue;
        await db.query(`
          INSERT INTO marketplace.marketplace_service_rate
            (uuid, service_id, uom_id, currency_code, price, min_quantity,
             valid_from, rate_conditions, active)
          VALUES (gen_random_uuid(), $1, $2, $3, $4, 1,
                  '2024-01-01', $5::jsonb, true)
        `, [sid, rate.uom, rate.ccy, rate.price, JSON.stringify({ descripcion: rate.desc })]);
      }
    }
    console.log('   ✓ servicios:', Object.keys(svcIds).length);

    // ────────────────────────────────────────────────────────────────────────
    // 8. ÓRDENES LOGÍSTICAS
    // ────────────────────────────────────────────────────────────────────────
    console.log('8. Órdenes logísticas...');

    const orders = [
      { num: 'ORD-2024-001', status: 'completed',  client: uClient.pid,      total: '4250.00' },
      { num: 'ORD-2024-002', status: 'completed',  client: uClient.pid,      total: '3100.00' },
      { num: 'ORD-2024-003', status: 'in_progress',client: uClient.pid,      total: '5800.00' },
      { num: 'ORD-2024-004', status: 'in_progress',client: uClient.pid,      total: '2900.00' },
      { num: 'ORD-2025-001', status: 'confirmed',  client: uClient.pid,      total: '3750.00' },
      { num: 'ORD-2025-002', status: 'in_progress',client: uClient.pid,      total: '6200.00' },
      { num: 'ORD-2025-003', status: 'draft',      client: pidClienteCorp,   total: '1850.00' },
      { num: 'ORD-2025-004', status: 'confirmed',  client: pidPetroquimica,  total: '22400.00' },
    ];

    const ordIds = {};
    for (const o of orders) {
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_logistics_order
          (uuid, client_id, reference_number, status, currency_code, total_amount, metadata, active)
        VALUES (gen_random_uuid(), $1, $2, $3, 'USD', $4, '{}', true)
        ON CONFLICT (reference_number) DO NOTHING RETURNING id
      `, [o.client, o.num, o.status, o.total]);

      let oid;
      if (r.rows.length) {
        oid = r.rows[0].id;
      } else {
        const sel = await db.query(
          `SELECT id FROM marketplace.marketplace_logistics_order WHERE reference_number=$1`, [o.num],
        );
        oid = sel.rows[0].id;
      }
      ordIds[o.num] = oid;
    }
    console.log('   ✓ órdenes:', Object.keys(ordIds).length);

    // ────────────────────────────────────────────────────────────────────────
    // 9. OPERACIONES DE IMPORTACIÓN
    // ────────────────────────────────────────────────────────────────────────
    console.log('9. Operaciones de importación...');

    const ops = [
      {
        num: 'OP-2024-0001', status: 'completed', client: uClient.pid,
        ord: ordIds['ORD-2024-001'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'USMIA', discharge: 'VECLG',
        eta: '2024-03-15', closed: '2024-04-02',
        sidunea: 'aceptada',
        cargo: { descripcion: 'Equipos electrónicos de consumo', bultos: 120, peso_kg: 2840, volumen_m3: 18.5, contenedores: ['MRKU1234567'] },
      },
      {
        num: 'OP-2024-0002', status: 'completed', client: uClient.pid,
        ord: ordIds['ORD-2024-002'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'NLRTM', discharge: 'VECLG',
        eta: '2024-06-20', closed: '2024-07-10',
        sidunea: 'aceptada',
        cargo: { descripcion: 'Maquinaria industrial textil', bultos: 8, peso_kg: 15600, volumen_m3: 42.0, contenedores: ['MSKU9876543', 'MSKU9876544'] },
      },
      {
        num: 'OP-2024-0003', status: 'customs_clearance', client: uClient.pid,
        ord: ordIds['ORD-2024-003'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'CNSHA', discharge: 'VECLG',
        eta: '2024-11-08', closed: null,
        sidunea: 'en_revision',
        cargo: { descripcion: 'Calzado deportivo (12,000 pares)', bultos: 480, peso_kg: 7200, volumen_m3: 55.0, contenedores: ['MSCU5544332'] },
      },
      {
        num: 'OP-2024-0004', status: 'received_agd', client: uClient.pid,
        ord: ordIds['ORD-2024-004'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'COBUN', discharge: 'VECLG',
        eta: '2024-12-01', closed: null,
        sidunea: 'pendiente',
        cargo: { descripcion: 'Alimentos procesados (conservas)', bultos: 840, peso_kg: 18900, volumen_m3: 28.0, contenedores: ['HLXU7788990', 'HLXU7788991'] },
      },
      {
        num: 'OP-2025-0001', status: 'in_transit', client: uClient.pid,
        ord: ordIds['ORD-2025-001'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'DEHAM', discharge: 'VECLG',
        eta: '2025-02-14', closed: null,
        sidunea: 'pendiente',
        cargo: { descripcion: 'Componentes automotrices OEM', bultos: 220, peso_kg: 9800, volumen_m3: 62.0, contenedores: ['HAPAG1122334', 'HAPAG1122335', 'HAPAG1122336'] },
      },
      {
        num: 'OP-2025-0002', status: 'customs_clearance', client: uClient.pid,
        ord: ordIds['ORD-2025-002'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'BRPOA', discharge: 'VECLG',
        eta: '2025-03-05', closed: null,
        sidunea: 'observada',
        cargo: { descripcion: 'Productos químicos industria (peligrosos)', bultos: 60, peso_kg: 24000, volumen_m3: 12.0, contenedores: ['EVERG3344556'] },
      },
      {
        num: 'OP-2025-0003', status: 'draft', client: pidClienteCorp,
        ord: ordIds['ORD-2025-003'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'USMIA', discharge: 'VECLG',
        eta: '2025-04-10', closed: null,
        sidunea: 'pendiente',
        cargo: { descripcion: 'Productos farmacéuticos genéricos', bultos: 95, peso_kg: 3200, volumen_m3: 9.0, contenedores: ['COSCO4455667'] },
      },
      {
        num: 'OP-2025-0004', status: 'in_transit', client: pidPetroquimica,
        ord: ordIds['ORD-2025-004'], agd: provAGD, customs: provAduana, ship: provShipping,
        loading: 'BEANR', discharge: 'VEPBL',
        eta: '2025-02-28', closed: null,
        sidunea: 'pendiente',
        cargo: { descripcion: 'Resinas plásticas HDPE y PP (petroquímica)', bultos: 1200, peso_kg: 120000, volumen_m3: 180.0, contenedores: ['MSC5566778', 'MSC5566779', 'MSC5566780', 'MSC5566781'] },
      },
    ];

    const opIds = {};
    for (const o of ops) {
      // reference_number (old required field) = same as operation_number
      // client_id (old required field) = same as client_partner_id
      // order_id (old required field) = ordId or a placeholder (0)
      const refNum = o.num.replace('OP-', 'REF-');
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_import_operation
          (uuid, operation_number, reference_number, order_id,
           client_id, client_partner_id,
           customs_agent_provider_id, agd_provider_id, shipping_line_provider_id,
           status, port_of_loading, port_of_discharge,
           eta, cargo_details, sidunea_state, closed_at, metadata, active)
        VALUES (gen_random_uuid(), $1, $2, $3,
                $4, $4,
                $5, $6, $7,
                $8, $9, $10, $11, $12::jsonb, $13, $14, '{}', true)
        ON CONFLICT (operation_number) WHERE operation_number IS NOT NULL DO NOTHING RETURNING id
      `, [o.num, refNum, o.ord, o.client, o.customs, o.agd, o.ship,
          o.status, o.loading, o.discharge, o.eta,
          JSON.stringify(o.cargo), o.sidunea,
          o.closed ?? null]);

      let oid;
      if (r.rows.length) {
        oid = r.rows[0].id;
      } else {
        const sel = await db.query(
          `SELECT id FROM marketplace.marketplace_import_operation WHERE operation_number=$1`, [o.num],
        );
        oid = sel.rows[0].id;
      }
      opIds[o.num] = oid;
    }
    console.log('   ✓ operaciones de importación:', Object.keys(opIds).length);

    // ────────────────────────────────────────────────────────────────────────
    // 10. EXPEDIENTES MAESTROS (Logistics Cases)
    // ────────────────────────────────────────────────────────────────────────
    console.log('10. Expedientes maestros...');

    const cases = [
      {
        fur: 'FUR-2024-001', type: 'import', status: 'closed',
        client: uClient.pid, owner: uAduana.uid,
        agent: pidAduana, agd: provAGD, transporter: provCarrier, ship: provShipping,
        loading: 'USMIA', discharge: 'VECLG', incoterm: 'FOB',
        eta: '2024-03-15', etd: '2024-02-28',
        cargo: { descripcion: 'Equipos electrónicos', peso: 2840, volumen: 18.5 },
        imp_op: opIds['OP-2024-0001'], sidunea: 'aceptada',
        closed: '2024-04-02T16:00:00Z',
        notes: 'Expediente cerrado exitosamente. Mercancía entregada al cliente sin observaciones.',
      },
      {
        fur: 'FUR-2024-002', type: 'import', status: 'closed',
        client: uClient.pid, owner: uAduana.uid,
        agent: pidAduana, agd: provAGD, transporter: provCarrier, ship: provShipping,
        loading: 'NLRTM', discharge: 'VECLG', incoterm: 'CIF',
        eta: '2024-06-20', etd: '2024-06-01',
        cargo: { descripcion: 'Maquinaria industrial', peso: 15600, volumen: 42.0 },
        imp_op: opIds['OP-2024-0002'], sidunea: 'aceptada',
        closed: '2024-07-10T12:00:00Z',
        notes: 'Aforo físico requerido por canal rojo. Resuelto sin incidencias.',
      },
      {
        fur: 'FUR-2024-003', type: 'import', status: 'in_progress',
        client: uClient.pid, owner: uAduana.uid,
        agent: pidAduana, agd: provAGD, transporter: provCarrier, ship: provShipping,
        loading: 'CNSHA', discharge: 'VECLG', incoterm: 'FOB',
        eta: '2024-11-08', etd: '2024-10-15',
        cargo: { descripcion: 'Calzado deportivo', peso: 7200, volumen: 55.0 },
        imp_op: opIds['OP-2024-0003'], sidunea: 'en_revision',
        closed: null,
        notes: 'En proceso de revisión documental SENIAT. Pendiente respuesta canal selectivo.',
      },
      {
        fur: 'FUR-2024-004', type: 'import', status: 'in_progress',
        client: uClient.pid, owner: uAduana.uid,
        agent: pidAduana, agd: provAGD, transporter: provCarrier, ship: provShipping,
        loading: 'COBUN', discharge: 'VECLG', incoterm: 'DDP',
        eta: '2024-12-01', etd: '2024-11-15',
        cargo: { descripcion: 'Alimentos procesados', peso: 18900, volumen: 28.0 },
        imp_op: opIds['OP-2024-0004'], sidunea: 'pendiente',
        closed: null,
        notes: 'Buque MAERSK SENTOSA fondeado. Esperando asignación de muelle.',
      },
      {
        fur: 'FUR-2025-001', type: 'import', status: 'in_progress',
        client: uClient.pid, owner: uAduana.uid,
        agent: pidAduana, agd: provAGD, transporter: provCarrier, ship: provShipping,
        loading: 'DEHAM', discharge: 'VECLG', incoterm: 'CIF',
        eta: '2025-02-14', etd: '2025-01-20',
        cargo: { descripcion: 'Componentes automotrices OEM', peso: 9800, volumen: 62.0 },
        imp_op: opIds['OP-2025-0001'], sidunea: 'pendiente',
        closed: null,
        notes: 'En tránsito. Última posición: Canal de Panamá.',
      },
      {
        fur: 'FUR-2025-002', type: 'import', status: 'observed',
        client: uClient.pid, owner: uRiesgos.uid,
        agent: pidAduana, agd: provAGD, transporter: null, ship: provShipping,
        loading: 'BRPOA', discharge: 'VECLG', incoterm: 'FOB',
        eta: '2025-03-05', etd: '2025-02-10',
        cargo: { descripcion: 'Productos químicos peligrosos', peso: 24000, volumen: 12.0 },
        imp_op: opIds['OP-2025-0002'], sidunea: 'observada',
        closed: null,
        notes: 'ALERTA: Expediente bajo observación por análisis de riesgo. Clasificación de riesgo: ALTO. Requiere autorización de nivel 2.',
      },
    ];

    const caseIds = {};
    for (const c of cases) {
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_logistics_cases
          (fur_code, operation_type, status, client_partner_id, owner_user_id,
           customs_agent_partner_id, agd_provider_id, transporter_provider_id,
           shipping_line_provider_id, port_of_loading, port_of_discharge,
           incoterm, eta, etd, cargo_details, import_operation_id,
           sidunea_state, closed_at, notes, active)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16,$17,$18,$19,true)
        ON CONFLICT DO NOTHING RETURNING id
      `, [c.fur, c.type, c.status, c.client, c.owner,
          c.agent, c.agd, c.transporter, c.ship,
          c.loading, c.discharge, c.incoterm, c.eta, c.etd,
          JSON.stringify(c.cargo), c.imp_op, c.sidunea, c.closed, c.notes]);

      let cid;
      if (r.rows.length) {
        cid = r.rows[0].id;
      } else {
        const sel = await db.query(
          `SELECT id FROM marketplace.marketplace_logistics_cases WHERE fur_code=$1`, [c.fur],
        );
        cid = sel.rows[0]?.id;
      }
      if (cid) caseIds[c.fur] = cid;
    }
    console.log('   ✓ expedientes:', Object.keys(caseIds).length);

    // ────────────────────────────────────────────────────────────────────────
    // 11. EVENTOS DE TIMELINE
    // ────────────────────────────────────────────────────────────────────────
    console.log('11. Eventos de timeline...');

    async function addEvent(caseId, type, title, desc, actor_uid, actor_name, module, when_) {
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_case_timeline_events
         WHERE case_id=$1 AND title=$2 AND occurred_at=$3 LIMIT 1`,
        [caseId, title, when_],
      );
      if (ex.rows.length) return;
      await db.query(`
        INSERT INTO marketplace.marketplace_case_timeline_events
          (case_id, event_type, title, description, actor_user_id, actor_name,
           module, visibility, occurred_at, metadata)
        VALUES ($1,$2,$3,$4,$5,$6,$7,'all',$8,'{}')
      `, [caseId, type, title, desc, actor_uid, actor_name, module, when_]);
    }

    if (caseIds['FUR-2024-001']) {
      const cid = caseIds['FUR-2024-001'];
      await addEvent(cid, 'case_opened',     'Expediente registrado',           'Se abre FUR-2024-001 para importación desde Miami.',                       uAduana.uid, 'Agente Aduanal Demo', 'operations', '2024-02-20T08:30:00Z');
      await addEvent(cid, 'document_upload', 'BL cargado al sistema',           'Conocimiento de embarque MAERSK #BL-2024-MIA-0078 recibido y validado.',   uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-02-22T09:15:00Z');
      await addEvent(cid, 'customs_submit',  'DUA presentado ante SENIAT',      'Declaración de importación DUA-2024-LG-11234 enviada al canal verde.',     uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-03-16T11:00:00Z');
      await addEvent(cid, 'customs_release', 'Autorización SENIAT',             'SENIAT otorga autorización de salida. Canal verde asignado.',               uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-03-18T14:30:00Z');
      await addEvent(cid, 'delivery',        'Mercancía entregada al cliente',  'Entrega completada en almacén del cliente. Recibe: Sr. Carlos Mendoza.',   uAgente.uid, 'Agente AGD',          'wms',        '2024-04-02T16:00:00Z');
    }

    if (caseIds['FUR-2024-002']) {
      const cid = caseIds['FUR-2024-002'];
      await addEvent(cid, 'case_opened',     'Expediente registrado',           'Importación de maquinaria desde Rotterdam. Peso total: 15.6 ton.',         uAduana.uid, 'Agente Aduanal Demo', 'operations', '2024-05-15T08:00:00Z');
      await addEvent(cid, 'document_upload', 'Documentos de embarque cargados', 'BL, Factura comercial y Packing List verificados.',                        uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-05-18T10:20:00Z');
      await addEvent(cid, 'customs_submit',  'DUA presentado',                  'DUA enviado. Canal rojo asignado. Se programa aforo físico.',               uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-06-21T09:00:00Z');
      await addEvent(cid, 'inspection',      'Aforo físico realizado',          'Inspector SENIAT verifica 4 de 8 bultos. Sin discrepancias.',              uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-06-25T11:45:00Z');
      await addEvent(cid, 'customs_release', 'Liberación SENIAT canal rojo',    'Expediente liberado tras aforo. Tarifa aplicada: Arancel 20%.',             uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-06-28T15:00:00Z');
      await addEvent(cid, 'delivery',        'Maquinaria entregada',            'Entrega en planta industrial cliente. Requirió grúa adicional.',            uAgente.uid, 'Agente AGD',          'wms',        '2024-07-10T12:00:00Z');
    }

    if (caseIds['FUR-2024-003']) {
      const cid = caseIds['FUR-2024-003'];
      await addEvent(cid, 'case_opened',     'Expediente registrado',           'Importación de calzado desde Shanghai. 12,000 pares (480 cajas).',         uAduana.uid, 'Agente Aduanal Demo', 'operations', '2024-10-01T08:00:00Z');
      await addEvent(cid, 'document_upload', 'BL y Factura recibidos',          'Documentos de origen chino verificados. Se solicita certificado sanitario.', uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-10-05T09:30:00Z');
      await addEvent(cid, 'customs_submit',  'DUA presentado. Canal selectivo', 'Canal selectivo asignado. Espera revisión documental extendida.',           uAduana.uid, 'Agente Aduanal Demo', 'sidunea',    '2024-11-09T10:00:00Z');
      await addEvent(cid, 'risk_flag',       'Revisión extendida SENIAT',       'SENIAT solicita certificado de sanidad y análisis arancelario adicional.',  uRiesgos.uid,'Analista de Riesgos', 'risk',       '2024-11-15T14:00:00Z');
    }

    if (caseIds['FUR-2024-004']) {
      const cid = caseIds['FUR-2024-004'];
      await addEvent(cid, 'case_opened',   'Expediente registrado',   'Importación de alimentos procesados. 840 cajas de conservas.',                       uAduana.uid, 'Agente Aduanal Demo', 'operations', '2024-11-01T08:00:00Z');
      await addEvent(cid, 'eta_update',    'Buque fondeado en rada',  'M/V MAERSK SENTOSA llegó a rada de La Guaira. Esperando asignación de muelle.',      uAgente.uid, 'Agente AGD',          'operations', '2024-12-01T06:00:00Z');
      await addEvent(cid, 'port_arrival',  'Contenedores descargados','HLXU7788990 y HLXU7788991 descargados. Trasladados a patio AGD.',                    uAgente.uid, 'Agente AGD',          'wms',        '2024-12-03T14:00:00Z');
    }

    if (caseIds['FUR-2025-001']) {
      const cid = caseIds['FUR-2025-001'];
      await addEvent(cid, 'case_opened',   'Expediente registrado',   'Importación OEM desde Hamburgo. 3 contenedores 40ft de componentes.',               uAduana.uid, 'Agente Aduanal Demo', 'operations', '2025-01-15T08:00:00Z');
      await addEvent(cid, 'eta_update',    'Buque en tránsito',       'M/V HAPAG TOKYO en ruta. Posición actual: Canal de Panamá. ETA estimado 14-Feb.',    uAgente.uid, 'Agente AGD',          'operations', '2025-02-05T12:00:00Z');
    }

    if (caseIds['FUR-2025-002']) {
      const cid = caseIds['FUR-2025-002'];
      await addEvent(cid, 'case_opened', 'Expediente registrado — OBSERVADO',
        'Importación de productos químicos peligrosos desde Porto Alegre. Marcado como expediente de alto riesgo desde apertura.',
        uAduana.uid, 'Agente Aduanal Demo', 'operations', '2025-02-01T08:00:00Z');
      await addEvent(cid, 'risk_flag',   'ALERTA DE RIESGO ACTIVADA',
        'Sistema detecta valor declarado 340% por encima del precio de referencia SIVIV. Expediente bloqueado para revisión.',
        uRiesgos.uid, 'Analista de Riesgos', 'risk', '2025-02-01T08:45:00Z');
    }

    console.log('   ✓ eventos de timeline insertados');

    // ────────────────────────────────────────────────────────────────────────
    // 12. WMS — ZONAS, UBICACIONES, INVENTARIO
    // ────────────────────────────────────────────────────────────────────────
    console.log('12. WMS — Zonas y ubicaciones...');

    const zones = [
      { code: 'ZONA-A', name: 'Almacén Seco A',    type: 'warehouse', cap: '4500', uom: 'm2',  desc: 'Bodega seca general. Temperatura ambiente. 4,500 m². Racks metálicos.' },
      { code: 'ZONA-B', name: 'Almacén Seco B',    type: 'warehouse', cap: '3200', uom: 'm2',  desc: 'Bodega seca especializada. Mercancía de alto valor y electrónicos.' },
      { code: 'ZONA-C', name: 'Patio Contenedores',type: 'yard',      cap: '800',  uom: 'teu', desc: 'Patio a cielo abierto para almacenaje de contenedores ISO.' },
      { code: 'ZONA-D', name: 'Área de Tránsito',  type: 'staging',   cap: '600',  uom: 'm2',  desc: 'Área temporal de recepción y despacho. Max 48h de permanencia.' },
    ];

    const zoneIds = {};
    for (const z of zones) {
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_agd_zone
          (uuid, provider_id, agd_profile_id, code, name, zone_type, description,
           capacity_value, capacity_uom, operational_restrictions, active)
        VALUES (gen_random_uuid(), $1, $1, $2, $3, $4, $5, $6, $7, '{}', true)
        ON CONFLICT DO NOTHING RETURNING id
      `, [provAGD, z.code, z.name, z.type, z.desc, z.cap, z.uom]);

      let zid;
      if (r.rows.length) {
        zid = r.rows[0].id;
      } else {
        const sel = await db.query(
          `SELECT id FROM marketplace.marketplace_agd_zone WHERE code=$1`, [z.code],
        );
        zid = sel.rows[0]?.id;
      }
      zoneIds[z.code] = zid;
    }

    // Ubicaciones
    const locIds = {};
    const locDefs = [
      // Zona A
      { code: 'A-R01-N1', name: 'Rack 01 Nivel 1', zone: 'ZONA-A', type: 'rack',    cap: '150', uom: 'm2' },
      { code: 'A-R01-N2', name: 'Rack 01 Nivel 2', zone: 'ZONA-A', type: 'rack',    cap: '150', uom: 'm2' },
      { code: 'A-R02-N1', name: 'Rack 02 Nivel 1', zone: 'ZONA-A', type: 'rack',    cap: '150', uom: 'm2' },
      { code: 'A-PISO-1', name: 'Piso General A1',  zone: 'ZONA-A', type: 'floor',   cap: '500', uom: 'm2' },
      // Zona B
      { code: 'B-VAULT-1', name: 'Bóveda Electrónica', zone: 'ZONA-B', type: 'block',  cap: '80',  uom: 'm2' },
      { code: 'B-R01-N1',  name: 'Rack Especial 01',   zone: 'ZONA-B', type: 'rack',   cap: '120', uom: 'm2' },
      // Zona C
      { code: 'C-ROW-A', name: 'Fila A Contenedores', zone: 'ZONA-C', type: 'block', cap: '100', uom: 'teu' },
      { code: 'C-ROW-B', name: 'Fila B Contenedores', zone: 'ZONA-C', type: 'block', cap: '100', uom: 'teu' },
      { code: 'C-ROW-C', name: 'Fila C Contenedores', zone: 'ZONA-C', type: 'block', cap: '100', uom: 'teu' },
      // Zona D
      { code: 'D-GATE-IN',  name: 'Puerta Entrada',  zone: 'ZONA-D', type: 'floor', cap: '200', uom: 'm2' },
      { code: 'D-GATE-OUT', name: 'Puerta Salida',   zone: 'ZONA-D', type: 'floor', cap: '200', uom: 'm2' },
    ];

    for (const l of locDefs) {
      if (!zoneIds[l.zone]) continue;
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_agd_location
          (uuid, zone_id, code, name, location_type, capacity_value, capacity_uom, occupied, active)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, false, true)
        ON CONFLICT DO NOTHING RETURNING id
      `, [zoneIds[l.zone], l.code, l.name, l.type, l.cap, l.uom]);

      let lid;
      if (r.rows.length) {
        lid = r.rows[0].id;
      } else {
        const sel = await db.query(
          `SELECT id FROM marketplace.marketplace_agd_location WHERE code=$1`, [l.code],
        );
        lid = sel.rows[0]?.id;
      }
      locIds[l.code] = lid;
    }
    console.log('   ✓ zonas:', Object.keys(zoneIds).length, '| ubicaciones:', Object.keys(locIds).length);

    // Inventario
    console.log('   WMS Inventario...');
    const inventoryItems = [
      {
        op: opIds['OP-2024-0001'], loc: 'A-R01-N1',
        type: 'electronics', ref: 'PROD-ELEC-2024-01',
        qty: 120, weight: '2840.000', status: 'dispatched',
        regime: 'importacion_definitiva', consignee: uClient.pid,
        entry: '2024-03-16', exit: '2024-04-02',
        gross: '3100.000', vol: '18.500',
      },
      {
        op: opIds['OP-2024-0002'], loc: 'A-PISO-1',
        type: 'machinery', ref: 'MACH-IND-2024-02',
        qty: 8, weight: '15600.000', status: 'dispatched',
        regime: 'importacion_definitiva', consignee: uClient.pid,
        entry: '2024-06-22', exit: '2024-07-10',
        gross: '16200.000', vol: '42.000',
      },
      {
        op: opIds['OP-2024-0003'], loc: 'A-R02-N1',
        type: 'footwear', ref: 'SHOE-SPORT-2024-03',
        qty: 480, weight: '7200.000', status: 'stored',
        regime: 'importacion_definitiva', consignee: uClient.pid,
        entry: '2024-11-10', exit: null,
        gross: '7600.000', vol: '55.000',
      },
      {
        op: opIds['OP-2024-0004'], loc: 'C-ROW-A',
        type: 'container_20ft', ref: 'HLXU7788990',
        qty: 1, weight: '18900.000', status: 'stored',
        regime: 'importacion_definitiva', consignee: uClient.pid,
        entry: '2024-12-03', exit: null,
        gross: '19400.000', vol: '28.000',
      },
      {
        op: opIds['OP-2024-0004'], loc: 'C-ROW-A',
        type: 'container_20ft', ref: 'HLXU7788991',
        qty: 1, weight: '18900.000', status: 'stored',
        regime: 'importacion_definitiva', consignee: uClient.pid,
        entry: '2024-12-03', exit: null,
        gross: '19400.000', vol: '28.000',
      },
      {
        op: opIds['OP-2025-0002'], loc: 'B-VAULT-1',
        type: 'chemicals', ref: 'CHEM-HZRD-2025-01',
        qty: 60, weight: '24000.000', status: 'blocked',
        regime: 'importacion_temporal', consignee: uClient.pid,
        entry: '2025-03-06', exit: null,
        gross: '24500.000', vol: '12.000',
      },
    ];

    for (const inv of inventoryItems) {
      const locId = locIds[inv.loc];
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_agd_inventory
         WHERE import_operation_id IS NOT DISTINCT FROM $1
           AND item_reference IS NOT DISTINCT FROM $2
           AND location_id IS NOT DISTINCT FROM $3 LIMIT 1`,
        [inv.op, inv.ref, locId],
      );
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_agd_inventory
          (uuid, provider_id, location_id, import_operation_id,
           item_type, item_reference, quantity, weight_kg, status,
           consignee_partner_id, customs_regime,
           gross_weight_kg, volume_m3, entry_at, exit_at,
           inventory_status, attributes)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9,
                $10, $11, $12, $13, $14, $8, '{}')
      `, [provAGD, locId, inv.op, inv.type, inv.ref, inv.qty,
          inv.weight, inv.status, inv.consignee, inv.regime,
          inv.gross, inv.vol, inv.entry, inv.exit]);
    }
    console.log('   ✓ inventario:', inventoryItems.length, 'ítems');

    // ────────────────────────────────────────────────────────────────────────
    // 13. SIDUNEA REFERENCES
    // ────────────────────────────────────────────────────────────────────────
    console.log('13. Referencias SIDUNEA...');

    const siduneas = [
      // OP-2024-0001 (completed)
      { op: opIds['OP-2024-0001'], type: 'bl',       num: 'MAEU-BL-2024-MIA-0078', code: 'ACEPTADO',    desc: 'Conocimiento de embarque Maersk, ruta Miami-La Guaira', recorded_by: uAduana.uid },
      { op: opIds['OP-2024-0001'], type: 'dua',      num: 'DUA-2024-LG-011234',    code: 'LIQUIDADO',   desc: 'Declaración de importación definitiva. Canal verde.', recorded_by: uAduana.uid },
      { op: opIds['OP-2024-0001'], type: 'manifest', num: 'ARR-2024-LG-003211',    code: 'PROCESADO',   desc: 'Constancia de arribo M/V MAERSK VALENCIA', recorded_by: uAgente.uid },
      // OP-2024-0002 (completed)
      { op: opIds['OP-2024-0002'], type: 'bl',       num: 'MAEU-BL-2024-RTM-0145', code: 'ACEPTADO',    desc: 'BL maquinaria industrial Rotterdam-La Guaira', recorded_by: uAduana.uid },
      { op: opIds['OP-2024-0002'], type: 'dua',      num: 'DUA-2024-LG-018567',    code: 'LIQUIDADO',   desc: 'DUA definitiva. Canal rojo — aforo físico completado.', recorded_by: uAduana.uid },
      // OP-2024-0003 (customs_clearance)
      { op: opIds['OP-2024-0003'], type: 'bl',       num: 'MAEU-BL-2024-SHA-0312', code: 'ACEPTADO',    desc: 'BL calzado Shanghai-La Guaira', recorded_by: uAduana.uid },
      { op: opIds['OP-2024-0003'], type: 'dua',      num: 'DUA-2024-LG-025891',    code: 'EN_REVISION', desc: 'DUA bajo revisión selectiva SENIAT.', recorded_by: uAduana.uid },
      // OP-2024-0004 (received_agd)
      { op: opIds['OP-2024-0004'], type: 'bl',       num: 'HLCU-BL-2024-BUN-0089', code: 'ACEPTADO',    desc: 'BL alimentos procesados Buenaventura-La Guaira', recorded_by: uAduana.uid },
      { op: opIds['OP-2024-0004'], type: 'manifest', num: 'ARR-2024-LG-008844',    code: 'PROCESADO',   desc: 'Arribo M/V MAERSK SENTOSA 01-Dic-2024', recorded_by: uAgente.uid },
      // OP-2025-0001 (in_transit)
      { op: opIds['OP-2025-0001'], type: 'bl',       num: 'HLBU-BL-2025-HAM-0023', code: 'PENDIENTE',   desc: 'BL componentes automotrices Hamburgo-La Guaira', recorded_by: uAduana.uid },
      // OP-2025-0002 (customs_clearance / observed)
      { op: opIds['OP-2025-0002'], type: 'bl',       num: 'EVEG-BL-2025-POA-0007', code: 'OBSERVADO',   desc: 'BL productos químicos Porto Alegre-La Guaira. EN REVISIÓN.', recorded_by: uAduana.uid },
      { op: opIds['OP-2025-0002'], type: 'dua',      num: 'DUA-2025-LG-000144',    code: 'BLOQUEADO',   desc: 'DUA bloqueado por alerta de riesgo.', recorded_by: uAduana.uid },
    ];

    for (const s of siduneas) {
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_sidunea_reference
         WHERE import_operation_id IS NOT DISTINCT FROM $1
           AND reference_type=$2 AND reference_number IS NOT DISTINCT FROM $3 LIMIT 1`,
        [s.op, s.type, s.num],
      );
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_sidunea_reference
          (uuid, import_operation_id, reference_type, reference_number,
           status_code, source_description, recorded_at, recorded_by,
           payload, is_official, active)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW(), $6, '{}', false, true)
      `, [s.op, s.type, s.num, s.code, s.desc, s.recorded_by]);
    }
    console.log('   ✓ referencias SIDUNEA:', siduneas.length);

    // ────────────────────────────────────────────────────────────────────────
    // 14. ALERTAS DE RIESGO
    // ────────────────────────────────────────────────────────────────────────
    console.log('14. Alertas de riesgo...');

    const alerts = [
      {
        op: opIds['OP-2025-0002'],
        code: 'VAL-DECL-001', name: 'Valor declarado excede umbral SIVIV',
        severity: 'critical', status: 'active',
        detected: 'USD 184,000 (declarado)',
        expected: 'USD 54,000 (precio referencia SIVIV)',
        desc: 'El valor FOB declarado por el importador supera en un 340% el precio de referencia SIVIV para la subpartida arancelaria 2915.21.00 (Ácido acético). Se requiere verificación de la factura comercial y certificado de origen.',
      },
      {
        op: opIds['OP-2024-0003'],
        code: 'DOC-EXP-002', name: 'Certificado sanitario vencido',
        severity: 'high', status: 'active',
        detected: 'Certificado MSAS vence 2024-10-31',
        expected: 'Vigencia mínima requerida: 90 días desde fecha de declaración',
        desc: 'El certificado sanitario presentado para la importación de calzado ha vencido. Se requiere certificado vigente del Ministerio de Salud (MSAS) antes de proceder con el aforo. El importador fue notificado el 2024-11-10.',
      },
      {
        op: opIds['OP-2024-0004'],
        code: 'PESO-DISC-003', name: 'Discrepancia en peso declarado vs. pesaje físico',
        severity: 'warning', status: 'active',
        detected: '19,400 kg (pesaje báscula AGD)',
        expected: '18,900 kg (peso BL declarado)',
        desc: 'Se detecta diferencia de 500 kg entre el peso declarado en el BL y el pesaje en báscula certificada AGD. La variación es del 2.6%, superior al umbral permitido del 2%. Se notifica a agencia aduanal para aclaratoria.',
      },
      {
        op: opIds['OP-2025-0001'],
        code: 'BULTOS-INC-004', name: 'Conteo de bultos incompleto',
        severity: 'warning', status: 'active',
        detected: '216 bultos (conteo físico recepción)',
        expected: '220 bultos (manifiesto de carga)',
        desc: 'Al momento del descuento del manifiesto de carga, se contabilizan 216 bultos físicos contra los 220 declarados. Diferencia de 4 bultos. Se inicia proceso de reclamo a naviera y se notifica al SENIAT para acta de reconocimiento.',
      },
    ];

    for (const a of alerts) {
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_risk_alert
         WHERE operation_id=$1 AND rule_code=$2 LIMIT 1`,
        [a.op, a.code],
      );
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_risk_alert
          (uuid, operation_id, rule_code, rule_name, severity, status,
           detected_value, expected_value, description, active)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, true)
      `, [a.op, a.code, a.name, a.severity, a.status,
          a.detected, a.expected, a.desc]);
    }
    console.log('   ✓ alertas de riesgo:', alerts.length);

    // ────────────────────────────────────────────────────────────────────────
    // 15. REFERENCIAS DE FACTURACIÓN
    // ────────────────────────────────────────────────────────────────────────
    console.log('15. Referencias de facturación...');

    const invoices = [
      { op: opIds['OP-2024-0001'], mov: 10001, num: 'AGD-FAC-2024-0234', status: 'posted', pay_st: 'paid',     total: '4250.00', residual: '0.00' },
      { op: opIds['OP-2024-0002'], mov: 10002, num: 'AGD-FAC-2024-0412', status: 'posted', pay_st: 'paid',     total: '3100.00', residual: '0.00' },
      { op: opIds['OP-2024-0003'], mov: 10003, num: 'AGD-FAC-2024-0678', status: 'posted', pay_st: 'partial',  total: '5800.00', residual: '2900.00' },
      { op: opIds['OP-2024-0004'], mov: 10004, num: 'AGD-FAC-2024-0812', status: 'draft',  pay_st: 'not_paid', total: '2900.00', residual: '2900.00' },
      { op: opIds['OP-2025-0001'], mov: 10005, num: 'AGD-FAC-2025-0028', status: 'draft',  pay_st: 'not_paid', total: '3750.00', residual: '3750.00' },
    ];

    for (const inv of invoices) {
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_invoice_reference
         WHERE invoice_number IS NOT DISTINCT FROM $1 LIMIT 1`,
        [inv.num],
      );
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_invoice_reference
          (import_operation_id, odoo_account_move_id, invoice_number,
           status, payment_state, amount_total, amount_residual, currency)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'USD')
      `, [inv.op, inv.mov, inv.num, inv.status, inv.pay_st, inv.total, inv.residual]);
    }
    console.log('   ✓ facturas:', invoices.length);

    // ────────────────────────────────────────────────────────────────────────
    // 15b. PAGOS (pasarela de pago — consistentes con el estado de cada factura)
    // ────────────────────────────────────────────────────────────────────────
    console.log('15b. Pagos...');

    // ref es la referencia legible y sirve de clave de idempotencia.
    const demoPayments = [
      { invNum: 'AGD-FAC-2024-0234', ref: 'PAG-2024-DEMO0234', method: 'transfer', bank: 'TRF-884512', amount: '4250.00' },
      { invNum: 'AGD-FAC-2024-0412', ref: 'PAG-2024-DEMO0412', method: 'card',     bank: 'AUTH-552190', amount: '3100.00' },
      { invNum: 'AGD-FAC-2024-0678', ref: 'PAG-2024-DEMO0678', method: 'transfer', bank: 'TRF-771034', amount: '2900.00' },
    ];

    let paymentsCreated = 0;
    for (const p of demoPayments) {
      const inv = await db.query(
        `SELECT id, import_operation_id, export_operation_id, currency
           FROM marketplace.marketplace_invoice_reference
          WHERE invoice_number = $1 LIMIT 1`,
        [p.invNum],
      );
      if (!inv.rows.length) continue;
      const row = inv.rows[0];
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_payment_reference WHERE payment_ref = $1 LIMIT 1`,
        [p.ref],
      );
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_payment_reference
          (payment_ref, invoice_id, import_operation_id, export_operation_id, partner_id,
           payment_method, reference_number, amount, currency, payment_date,
           status, confirmed_by, confirmed_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_DATE, 'confirmed', $10, NOW())
      `, [
        p.ref, row.id, row.import_operation_id, row.export_operation_id, uClient.pid,
        p.method, p.bank, p.amount, row.currency || 'USD', uAdmin.uid,
      ]);
      paymentsCreated++;
    }
    console.log('   ✓ pagos:', paymentsCreated);

    // ────────────────────────────────────────────────────────────────────────
    // 16. VEHÍCULOS
    // ────────────────────────────────────────────────────────────────────────
    console.log('16. Vehículos...');

    const vehicles = [
      { plate: 'A4B-28C', type: 'chassis', brand: 'Mercedes-Benz', model: 'Actros 2651', year: 2021, weight: '30000', status: 'available' },
      { plate: 'K7G-45P', type: 'truck',   brand: 'Volvo',         model: 'FH 500',      year: 2022, weight: '28000', status: 'in_transit' },
      { plate: 'M3J-91T', type: 'truck',   brand: 'Freightliner',  model: 'Cascadia 126',year: 2020, weight: '25000', status: 'available' },
    ];

    for (const v of vehicles) {
      await db.query(`
        INSERT INTO marketplace.marketplace_vehicle
          (uuid, provider_id, plate_number, vehicle_type, brand, model,
           year, max_weight_kg, status, metadata)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, '{}')
        ON CONFLICT (plate_number) DO NOTHING
      `, [provCarrier, v.plate, v.type, v.brand, v.model, v.year, v.weight, v.status]);
    }
    console.log('   ✓ vehículos:', vehicles.length);

    // ────────────────────────────────────────────────────────────────────────
    // 17. COTIZACIONES (flujo comercial: cliente → proveedor → aceptar → orden)
    // ────────────────────────────────────────────────────────────────────────
    console.log('17. Cotizaciones...');

    // Estados reales en BD: rfq | quoted | accepted | rejected | expired
    const quotes = [
      { ref: 'COT-2025-001', status: 'quoted', svc: 'ALM-001', qty: 30, unit: '2.50',   notes: 'Almacenaje de 30 m² por 30 días' },
      { ref: 'COT-2025-002', status: 'quoted', svc: 'ADU-001', qty: 1,  unit: '350.00', notes: 'Declaración de importación (DUA)' },
      { ref: 'COT-2025-003', status: 'rfq',    svc: 'TRN-001', qty: 2,  unit: '0',      notes: 'Transporte de 2 contenedores — pendiente de cotizar' },
    ];

    let quotesCreated = 0;
    for (const q of quotes) {
      const svcId = svcIds[q.svc];
      if (!svcId) continue;
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_quotation WHERE reference_number = $1`, [q.ref],
      );
      if (ex.rows.length) continue;

      const subtotal = (q.qty * parseFloat(q.unit)).toFixed(2);
      const total = q.status === 'rfq' ? '0.00' : subtotal;

      const ins = await db.query(`
        INSERT INTO marketplace.marketplace_quotation
          (uuid, active, client_id, provider_id, reference_number, status, currency_code, total_amount, client_notes)
        VALUES (gen_random_uuid(), true, $1, $2, $3, $4, 'USD', $5, $6)
        RETURNING id
      `, [uClient.pid, provAGD, q.ref, q.status, total, q.notes]);

      await db.query(`
        INSERT INTO marketplace.marketplace_quotation_line
          (uuid, quotation_id, service_id, quantity, unit_price, subtotal, tax_amount, total)
        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, 0, $6)
      `, [ins.rows[0].id, svcId, q.qty, q.unit, q.status === 'rfq' ? '0' : subtotal, q.status === 'rfq' ? '0' : subtotal]);

      quotesCreated += 1;
    }
    console.log('   ✓ cotizaciones:', quotesCreated, 'nuevas');

    // ────────────────────────────────────────────────────────────────────────
    // 18. CHECKLIST DOCUMENTAL por operación de importación (flujo aduanal)
    // ────────────────────────────────────────────────────────────────────────
    console.log('18. Checklist documental...');

    // Documentos maestros (orden fijo). mand = obligatorio.
    const docTemplate = [
      { code: 'BL',      name: 'Conocimiento de Embarque (BL)', mand: true },
      { code: 'FACTURA', name: 'Factura Comercial',             mand: true },
      { code: 'PACKING', name: 'Lista de Empaque',              mand: true },
      { code: 'DUA',     name: 'Declaración Única de Aduanas',  mand: true },
      { code: 'ORIGEN',  name: 'Certificado de Origen',         mand: false },
      { code: 'SEGURO',  name: 'Póliza de Seguro',              mand: false },
    ];
    // Perfiles de avance por estado de operación (estados de validación por doc)
    const LEVELS = {
      full:     ['approved', 'approved', 'approved', 'approved', 'approved',   'approved'],
      partial:  ['approved', 'approved', 'approved', 'under_review', 'pending', 'pending'],
      partial2: ['approved', 'approved', 'approved', 'pending',  'pending',     'pending'],
      minimal:  ['uploaded', 'pending',  'pending',  'pending',  'pending',     'pending'],
      none:     ['pending',  'pending',  'pending',  'pending',  'pending',     'pending'],
    };
    const opLevels = {
      'OP-2024-0001': 'full',     'OP-2024-0002': 'full',
      'OP-2024-0003': 'partial',  'OP-2024-0004': 'partial2',
      'OP-2025-0001': 'minimal',  'OP-2025-0002': 'partial',
      'OP-2025-0003': 'none',     'OP-2025-0004': 'minimal',
    };

    let checklistCreated = 0;
    for (const [opNum, level] of Object.entries(opLevels)) {
      const opId = opIds[opNum];
      if (!opId) continue;
      const ex = await db.query(
        `SELECT id FROM marketplace.marketplace_document_checklist WHERE import_operation_id = $1 LIMIT 1`, [opId],
      );
      if (ex.rows.length) continue;

      const states = LEVELS[level];
      for (let i = 0; i < docTemplate.length; i += 1) {
        const doc = docTemplate[i];
        const state = states[i];
        let custDocId = null;

        // Si el doc fue cargado/aprobado, dejamos constancia del documento de aduana
        if (state === 'uploaded' || state === 'approved' || state === 'under_review') {
          const cdStatus = state === 'approved' ? 'approved' : (state === 'under_review' ? 'under_review' : 'uploaded');
          const cd = await db.query(`
            INSERT INTO marketplace.marketplace_customs_document
              (uuid, active, import_operation_id, document_type, reference_number, status, is_official, version_no, doc_metadata)
            VALUES (gen_random_uuid(), true, $1, $2, $3, $4, false, 1, '{}')
            RETURNING id
          `, [opId, doc.code, `${doc.code}-${opNum}`, cdStatus]);
          custDocId = cd.rows[0].id;
        }

        await db.query(`
          INSERT INTO marketplace.marketplace_document_checklist
            (import_operation_id, document_type, document_type_code, is_required, mandatory,
             customs_document_id, validation_state, remarks)
          VALUES ($1, $2, $3, $4, $4, $5, $6, $7)
        `, [opId, doc.name, doc.code, doc.mand, custDocId, state, null]);
        checklistCreated += 1;
      }
    }
    console.log('   ✓ ítems de checklist documental:', checklistCreated);

    // ────────────────────────────────────────────────────────────────────────
    // 19. CONTROL (semáforos + soft-locks) y TOS (slots, citas, gates) + báscula
    // ────────────────────────────────────────────────────────────────────────
    console.log('19. Control + TOS + báscula...');

    // 19a. Semáforos por expediente (green/yellow/red/grey)
    const semaphores = [
      { fur: 'FUR-2024-001', status: 'green',  ready: true,  reasons: ['Documentación completa y validada'], recs: ['Listo para gate-out'] },
      { fur: 'FUR-2024-002', status: 'green',  ready: true,  reasons: ['Aforo físico conforme'], recs: ['Listo para despacho'] },
      { fur: 'FUR-2024-003', status: 'yellow', ready: false, reasons: ['DUA en revisión selectiva', 'Certificado sanitario pendiente'], recs: ['Actualizar certificado MSAS'] },
      { fur: 'FUR-2024-004', status: 'yellow', ready: false, reasons: ['Mercancía en patio, DUA no liquidado'], recs: ['Completar declaración'] },
      { fur: 'FUR-2025-001', status: 'green',  ready: false, reasons: ['En tránsito, documentación preliminar OK'], recs: ['Esperar arribo'] },
      { fur: 'FUR-2025-002', status: 'red',    ready: false, reasons: ['Alerta de riesgo crítica activa', 'Valor declarado fuera de rango SIVIV'], recs: ['Requiere autorización nivel 2', 'Revisar factura comercial'] },
    ];
    let semCreated = 0;
    for (const s of semaphores) {
      const caseId = caseIds[s.fur];
      if (!caseId) continue;
      const ex = await db.query(`SELECT id FROM marketplace.marketplace_case_semaphores WHERE case_id = $1`, [caseId]);
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_case_semaphores
          (case_id, status, reasons, recommendations, gate_out_ready, evaluated_by)
        VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6)
      `, [caseId, s.status, JSON.stringify(s.reasons), JSON.stringify(s.recs), s.ready, uRiesgos.uid]);
      semCreated += 1;
    }

    // 19b. Soft-locks (bloqueos blandos) en expedientes con incidencia
    const softLocks = [
      { fur: 'FUR-2025-002', status: 'active', severity: 'critical', mod: 'risk',    reason: 'Valor declarado 340% sobre referencia SIVIV — expediente bloqueado', by: uRiesgos.uid },
      { fur: 'FUR-2024-003', status: 'active', severity: 'warning',  mod: 'customs',  reason: 'Certificado sanitario vencido — pendiente de actualización', by: uAduana.uid },
    ];
    let lockCreated = 0;
    for (const l of softLocks) {
      const caseId = caseIds[l.fur];
      if (!caseId) continue;
      const ex = await db.query(`SELECT id FROM marketplace.marketplace_soft_locks WHERE case_id = $1 AND source_module = $2`, [caseId, l.mod]);
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_soft_locks
          (case_id, status, severity, source_module, reason, created_by)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [caseId, l.status, l.severity, l.mod, l.reason, l.by]);
      lockCreated += 1;
    }

    // 19c. Choferes (Transpetrol)
    const driversData = [
      { doc: 'V-12345678', name: 'José Ramírez',  lic: 'LIC-A-99281', status: 'available' },
      { doc: 'V-23456789', name: 'Carlos Pérez',  lic: 'LIC-A-88172', status: 'on_trip' },
      { doc: 'V-34567890', name: 'Luis González', lic: 'LIC-A-77263', status: 'available' },
    ];
    const driverIds = [];
    for (const d of driversData) {
      const ex = await db.query(`SELECT id FROM marketplace.marketplace_driver WHERE identity_document = $1`, [d.doc]);
      if (ex.rows.length) { driverIds.push(ex.rows[0].id); continue; }
      const r = await db.query(`
        INSERT INTO marketplace.marketplace_driver
          (uuid, active, provider_id, identity_document, full_name, license_number, status, metadata)
        VALUES (gen_random_uuid(), true, $1, $2, $3, $4, $5, '{}')
        RETURNING id
      `, [provCarrier, d.doc, d.name, d.lic, d.status]);
      driverIds.push(r.rows[0].id);
    }

    const vehRows = (await db.query(`SELECT id FROM marketplace.marketplace_vehicle ORDER BY id`)).rows;
    const vehIds = vehRows.map((v) => v.id);

    // 19d. TOS: slots + citas + gates (idempotente: solo si no hay citas)
    const apptCount = (await db.query(`SELECT COUNT(*) c FROM marketplace.marketplace_tos_appointment`)).rows[0].c;
    let slotCreated = 0, apptCreated = 0, gateCreated = 0;
    if (Number(apptCount) === 0 && driverIds.length && vehIds.length) {
      const d1 = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const d2 = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
      const slotDefs = [
        { date: d1, start: '08:00:00', end: '10:00:00', cap: 10, booked: 2 },
        { date: d1, start: '10:00:00', end: '12:00:00', cap: 10, booked: 1 },
        { date: d2, start: '08:00:00', end: '10:00:00', cap: 10, booked: 1 },
      ];
      const slotIds = [];
      for (const s of slotDefs) {
        const r = await db.query(`
          INSERT INTO marketplace.marketplace_tos_slot
            (agd_provider_id, slot_date, start_time, end_time, total_capacity, booked_count, active)
          VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING id
        `, [provAGD, s.date, s.start, s.end, s.cap, s.booked]);
        slotIds.push(r.rows[0].id);
        slotCreated += 1;
      }
      const apptDefs = [
        { slot: 0, veh: 0, drv: 0, op: 'OP-2024-0004', status: 'completed' },
        { slot: 0, veh: 1, drv: 1, op: 'OP-2025-0001', status: 'arrived' },
        { slot: 1, veh: 2, drv: 2, op: 'OP-2024-0003', status: 'scheduled' },
        { slot: 2, veh: 0, drv: 0, op: 'OP-2025-0004', status: 'scheduled' },
      ];
      for (const a of apptDefs) {
        const r = await db.query(`
          INSERT INTO marketplace.marketplace_tos_appointment
            (uuid, slot_id, import_operation_id, vehicle_id, driver_id, status, qr_token, notes)
          VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, gen_random_uuid(), $6)
          RETURNING id
        `, [slotIds[a.slot], opIds[a.op] ?? null, vehIds[a.veh], driverIds[a.drv], a.status, `Cita ${a.status}`]);
        apptCreated += 1;
        const apptId = r.rows[0].id;
        // Gates: arrived → gate_in; completed → gate_in + gate_out
        if (a.status === 'arrived' || a.status === 'completed') {
          await db.query(`
            INSERT INTO marketplace.marketplace_gate_control
              (uuid, appointment_id, operator_id, event_type, recorded_at, observations)
            VALUES (gen_random_uuid(), $1, $2, 'gate_in', NOW() - interval '3 hours', 'Ingreso de unidad')
          `, [apptId, uRomana.uid]);
          gateCreated += 1;
        }
        if (a.status === 'completed') {
          await db.query(`
            INSERT INTO marketplace.marketplace_gate_control
              (uuid, appointment_id, operator_id, event_type, recorded_at, observations)
            VALUES (gen_random_uuid(), $1, $2, 'gate_out', NOW() - interval '1 hours', 'Salida de unidad')
          `, [apptId, uRomana.uid]);
          gateCreated += 1;
        }
      }
    }

    // 19e. Tickets de báscula (romana)
    const ticketsData = [
      { num: 'ROM-2024-00010001', fur: 'FUR-2024-004', veh: 0, gross: '19400.000', tare: '14000.000', net: '5400.000', declared: '5300.000', diff: '1.887', exceeded: false },
      { num: 'ROM-2024-00010002', fur: 'FUR-2024-002', veh: 1, gross: '16200.000', tare: '13000.000', net: '3200.000', declared: '3200.000', diff: '0.000', exceeded: false },
      { num: 'ROM-2025-00010003', fur: 'FUR-2025-002', veh: 2, gross: '24500.000', tare: '13000.000', net: '11500.000', declared: '10000.000', diff: '15.000', exceeded: true },
    ];
    let ticketCreated = 0;
    for (const t of ticketsData) {
      const ex = await db.query(`SELECT id FROM marketplace.marketplace_scale_tickets WHERE ticket_number = $1`, [t.num]);
      if (ex.rows.length) continue;
      await db.query(`
        INSERT INTO marketplace.marketplace_scale_tickets
          (ticket_number, case_id, vehicle_id, gross_weight_kg, tare_kg, net_weight_kg,
           declared_weight_kg, difference_pct, tolerance_pct, tolerance_exceeded, scale_operator_id, weighed_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, '5.000', $9, $10, NOW() - interval '1 day')
      `, [t.num, caseIds[t.fur] ?? null, vehIds[t.veh] ?? null, t.gross, t.tare, t.net, t.declared, t.diff, t.exceeded, uRomana.uid]);
      ticketCreated += 1;
    }

    console.log(`   ✓ semáforos: ${semCreated} | soft-locks: ${lockCreated} | choferes: ${driverIds.length} | slots: ${slotCreated} | citas: ${apptCreated} | gates: ${gateCreated} | básculas: ${ticketCreated}`);

    // ────────────────────────────────────────────────────────────────────────
    // 20. ÓRDENES DE TRANSPORTE + RASTREO (rol transportista)
    // ────────────────────────────────────────────────────────────────────────
    console.log('20. Órdenes de transporte...');

    // Asignación realista por orden: la pending queda SIN unidad (para mostrar el
    // flujo de asignación); la in_transit con unidad ocupada; la completed liberada.
    const transportOrders = [
      { num: 'TRN-2024-0001', ord: ordIds['ORD-2024-001'], state: 'completed',  veh: 0,    drv: 0,    vehStatus: 'available',  drvStatus: 'available', origin: 'La Guaira',      dest: 'Caracas', track: [
          { st: 'assigned',   note: 'Unidad y chofer asignados',   lat: '10.6030', lng: '-66.9340', spd: '0'  },
          { st: 'in_transit', note: 'Salida de puerto La Guaira',  lat: '10.5900', lng: '-66.9000', spd: '62' },
          { st: 'arrived',    note: 'Llegada a patio Caracas',     lat: '10.4880', lng: '-66.8790', spd: '0'  },
          { st: 'completed',  note: 'Descarga completada',         lat: '10.4880', lng: '-66.8790', spd: '0'  },
      ] },
      { num: 'TRN-2024-0002', ord: ordIds['ORD-2024-002'], state: 'in_transit', veh: 1,    drv: 1,    vehStatus: 'in_transit', drvStatus: 'on_trip',   origin: 'Puerto Cabello', dest: 'Valencia', track: [
          { st: 'assigned',   note: 'Unidad asignada',            lat: '10.4730', lng: '-68.0130', spd: '0'  },
          { st: 'in_transit', note: 'En ruta hacia Valencia',     lat: '10.3200', lng: '-67.9800', spd: '58' },
      ] },
      { num: 'TRN-2025-0001', ord: ordIds['ORD-2025-001'], state: 'pending',    veh: null, drv: null, origin: 'La Guaira',      dest: 'Maracay', track: [] },
    ];

    let transportCreated = 0;
    for (const t of transportOrders) {
      const ex = await db.query(`SELECT id FROM marketplace.marketplace_transport_order WHERE transport_order_number = $1`, [t.num]);
      if (ex.rows.length) continue;
      const vehId = t.veh != null ? (vehIds[t.veh] ?? null) : null;
      const drvId = t.drv != null ? (driverIds[t.drv] ?? null) : null;
      const ins = await db.query(`
        INSERT INTO marketplace.marketplace_transport_order
          (uuid, active, transport_order_number, logistics_order_id, carrier_provider_id, vehicle_id, driver_id,
           state, origin, destination, cargo_details, scheduled_pickup_at)
        VALUES (gen_random_uuid(), true, $1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, '{}'::jsonb, NOW())
        RETURNING id
      `, [t.num, t.ord ?? null, provCarrier, vehId, drvId, t.state,
          JSON.stringify({ city: t.origin }), JSON.stringify({ city: t.dest })]);
      const toId = ins.rows[0].id;
      // Estado realista de la unidad según el viaje.
      if (vehId && t.vehStatus) await db.query(`UPDATE marketplace.marketplace_vehicle SET status=$2 WHERE id=$1`, [vehId, t.vehStatus]);
      if (drvId && t.drvStatus) await db.query(`UPDATE marketplace.marketplace_driver SET status=$2 WHERE id=$1`, [drvId, t.drvStatus]);
      for (let i = 0; i < t.track.length; i++) {
        const ev = t.track[i];
        await db.query(`
          INSERT INTO marketplace.marketplace_transport_tracking
            (uuid, active, transport_order_id, status, event_at, latitude, longitude, speed_kph, source, notes)
          VALUES (gen_random_uuid(), true, $1, $2, NOW() - ($3 || ' hours')::interval, $4, $5, $6, 'carrier_portal', $7)
        `, [toId, ev.st, String((t.track.length - i) * 3), ev.lat, ev.lng, ev.spd, ev.note]);
      }
      transportCreated += 1;
    }
    console.log('   ✓ órdenes de transporte:', transportCreated);

    // ────────────────────────────────────────────────────────────────────────
    // FIN
    // ────────────────────────────────────────────────────────────────────────
    await db.query('COMMIT');

    console.log('\n✅  Seed completado con éxito.\n');
    console.log('  Usuarios demo (contraseña: demo123):');
    console.log('    cliente@demo.com  → dashboard cliente');
    console.log('    agente@agd.com    → dashboard AGD / WMS');
    console.log('    aduana@agd.com    → dashboard aduanal');
    console.log('    romana@agd.com    → dashboard almacén');
    console.log('    riesgos@agd.com   → dashboard riesgos');
    console.log('    transporte@agd.com → dashboard transportista');
    console.log('    admin@agd.com     → dashboard admin\n');

  } catch (err) {
    await db.query('ROLLBACK');
    console.error('\n❌  Seed falló:', err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    await db.end();
  }
}

seed();
