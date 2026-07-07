# BD.md

## Modelo de Base de Datos — Marketplace Logístico AGD (tablas tipo Odoo) bajo SIDUNEA

**Proyecto:** Marketplace Logístico AGD
**Motor recomendado:** PostgreSQL 15 o superior
**ORM:** TypeORM (NestJS)
**Criterio rector:** sin integración directa con ERP Odoo ni con SIDUNEA
**Versión:** 1.0
**Documentos relacionados:** `Plan.md`, `Design.md`, `Rules.md`

---

## 1. Alcance y regla fundamental

Este documento define el modelo de datos del Marketplace Logístico AGD usando una **referencia de estilo Odoo**. Es importante entender qué significa "tipo Odoo" en este proyecto:

- **No existe integración con el ERP Odoo** (ni instancia, ni sincronización, ni lectura/escritura).
- El esquema `odoo_ref` implementa una **referencia autónoma y mínima** inspirada en la normalización y la nomenclatura de Odoo (mismos nombres de modelo, mismos campos estándar, mismas relaciones conceptuales).
- El esquema `marketplace` contiene la **lógica propia** del Marketplace AGD.
- La estructura documental SIDUNEA es **referencial**: registra números, estados, evidencias y trazabilidad, pero **no genera actos aduaneros oficiales** (`is_official = FALSE` por constraint).
- Los datos oficiales deben validarse mediante los canales autorizados por SENIAT/SIDUNEA.

---

## 2. Esquemas

| Esquema | Responsabilidad |
|---|---|
| `odoo_ref` | Usuarios, empresas, roles, catálogo, precios, ventas, inventario, facturación, pagos, adjuntos y reputación, como referencia normalizada autónoma estilo Odoo |
| `marketplace` | Marketplace multi-proveedor, AGD, TOS/WMS, operaciones, documentos SIDUNEA referenciales, transporte, pagos, dashboards, SEO y auditoría |

---

## 3. Convenciones tipo Odoo

El estilo Odoo se aplica de forma consistente:

- **Nomenclatura de modelo a tabla:** los nombres siguen el patrón de modelo Odoo (`res.partner` → `res_partner`, `sale.order` → `sale_order`, `stock.warehouse` → `stock_warehouse`, `account.move` → `account_move`).
- **Campos estándar Odoo:** cada entidad incluye `id`, `active` (archivado lógico estilo Odoo), `name` o `display_name` cuando aplica, y marcas temporales.
- **Relaciones Many2one** mediante campos con sufijo `_id` y `REFERENCES` a la tabla destino.
- **Relaciones Many2many** mediante tablas de relación `_rel` (por ejemplo `res_groups_users_rel`).
- **Catálogos y configuración** vía `ir_config_parameter`, categorías y unidades de medida (`uom_uom`, `uom_category`), siguiendo el modelo Odoo.

Convenciones técnicas PostgreSQL del proyecto:

| Aspecto | Convención |
|---|---|
| Clave primaria | `BIGINT GENERATED ALWAYS AS IDENTITY` |
| Identificador público | `UUID DEFAULT gen_random_uuid()` |
| Fechas | `TIMESTAMPTZ` |
| Importes | `NUMERIC(18,2)` |
| Pesos / cantidades | `NUMERIC(18,3)` o `NUMERIC(18,4)` |
| Estructuras flexibles | `JSONB` |
| Borrado lógico | `deleted_at` (y `active` estilo Odoo) |
| Auditoría | `created_by`, `updated_by`, `created_at`, `updated_at` |
| Estados críticos | `CHECK`, catálogos y reglas de bloqueo |

---

## 4. Inventario completo de tablas (95)

### 4.1 Esquema `odoo_ref` — referencias estilo Odoo (28 tablas)

**Seguridad e identidad**

| Tabla | Modelo Odoo de referencia |
|---|---|
| `res_partner` | `res.partner` (empresas y personas) |
| `res_users` | `res.users` |
| `res_groups` | `res.groups` (grupos/roles) |
| `res_groups_users_rel` | relación Many2many usuarios-grupos |
| `ir_model_access` | `ir.model.access` (ACL por modelo) |
| `ir_rule` | `ir.rule` (reglas de registro / ABAC) |
| `ir_config_parameter` | `ir.config_parameter` (parámetros) |

**Comercial y catálogo**

| Tabla | Modelo Odoo de referencia |
|---|---|
| `product_category` | `product.category` |
| `uom_category` | `uom.category` |
| `uom_uom` | `uom.uom` |
| `product_template` | `product.template` (servicios) |
| `product_product` | `product.product` (variantes) |
| `product_pricelist` | `product.pricelist` |
| `product_pricelist_item` | `product.pricelist.item` |
| `crm_lead` | `crm.lead` |
| `sale_order` | `sale.order` |
| `sale_order_line` | `sale.order.line` |

**Inventario y finanzas**

| Tabla | Modelo Odoo de referencia |
|---|---|
| `stock_warehouse` | `stock.warehouse` |
| `stock_location` | `stock.location` |
| `stock_quant` | `stock.quant` |
| `stock_picking` | `stock.picking` |
| `stock_move` | `stock.move` |
| `account_move` | `account.move` (facturas) |
| `account_move_line` | `account.move.line` |
| `payment_provider` | `payment.provider` |
| `payment_transaction` | `payment.transaction` |
| `ir_attachment` | `ir.attachment` |
| `rating_rating` | `rating.rating` |

### 4.2 Esquema `marketplace` — lógica propia (67 tablas)

**Proveedores y perfiles**

`marketplace_provider`, `marketplace_provider_profile`, `marketplace_provider_verification`, `marketplace_agd_profile`, `marketplace_carrier_profile`, `marketplace_customs_agent_profile`, `marketplace_consolidator_profile`, `marketplace_shipping_line_profile`.

**Catálogo de servicios**

`marketplace_service_category`, `marketplace_logistics_service`, `marketplace_service_requirement`, `marketplace_service_rate`.

**Cotización, carrito y órdenes**

`marketplace_quotation`, `marketplace_quotation_line`, `marketplace_logistics_cart`, `marketplace_logistics_cart_line`, `marketplace_logistics_order`, `marketplace_logistics_order_line`, `marketplace_provider_suborder`.

**Operaciones**

`marketplace_import_operation`, `marketplace_export_operation`, `marketplace_operation_timeline`.

**AGD y WMS**

`marketplace_agd_zone`, `marketplace_agd_location`, `marketplace_reception_act`, `marketplace_reception_act_line`, `marketplace_agd_inventory`, `marketplace_agd_inventory_movement`, `marketplace_cargo_location`, `marketplace_relocation_request`.

**Transporte y gates**

`marketplace_vehicle`, `marketplace_driver`, `marketplace_exit_pass`, `marketplace_gate_control`, `marketplace_transport_order`, `marketplace_transport_tracking`.

**Gobernanza SIDUNEA referencial**

`marketplace_sidunea_reference`, `marketplace_sidunea_status_log`, `marketplace_sidunea_blocking_rule`, `marketplace_vessel`, `marketplace_voyage`, `marketplace_manifest_reference`, `marketplace_bl_reference`, `marketplace_container_reference`, `marketplace_dec_head`, `marketplace_dec_item`, `marketplace_dva_reference`, `marketplace_customs_document`, `marketplace_document_checklist`, `marketplace_document_observation`, `marketplace_document_validation`, `marketplace_cross_audit`.

**Pagos, comisiones y auditoría**

`marketplace_invoice_reference`, `marketplace_audit_log`, `marketplace_payment_split`, `marketplace_commission_rule`, `marketplace_commission_line`, `marketplace_payout`.

**Dashboards, módulos, SEO y búsqueda**

`marketplace_dashboard`, `marketplace_dashboard_widget`, `marketplace_module_registry`, `marketplace_module_page`, `marketplace_module_subpage`, `marketplace_seo_landing`, `marketplace_jsonld_schema`, `marketplace_search_log`, `marketplace_saved_search`.

---

## 5. DDL de referencia (extensiones y esquemas)

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE SCHEMA IF NOT EXISTS odoo_ref;
CREATE SCHEMA IF NOT EXISTS marketplace;

COMMENT ON SCHEMA odoo_ref IS
'Esquema autónomo inspirado en modelos normalizados de Odoo. No es una base Odoo y no existe sincronización.';

COMMENT ON SCHEMA marketplace IS
'Esquema propio del Marketplace Logístico AGD, TOS, WMS y gobernanza documental SIDUNEA referencial.';
```

---

## 6. DDL de tablas estilo Odoo (`odoo_ref`)

### 6.1 res_partner

```sql
CREATE TABLE IF NOT EXISTS odoo_ref.res_partner (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id BIGINT REFERENCES odoo_ref.res_partner(id),
    company_type VARCHAR(20) NOT NULL DEFAULT 'company'
        CHECK (company_type IN ('person','company')),
    name VARCHAR(255) NOT NULL,
    vat VARCHAR(64),
    email VARCHAR(255),
    phone VARCHAR(64),
    mobile VARCHAR(64),
    street VARCHAR(255),
    street2 VARCHAR(255),
    city VARCHAR(128),
    state_name VARCHAR(128),
    country_code CHAR(2),
    zip VARCHAR(32),
    website VARCHAR(255),
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 6.2 res_users

```sql
CREATE TABLE IF NOT EXISTS odoo_ref.res_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    partner_id BIGINT NOT NULL REFERENCES odoo_ref.res_partner(id),
    login VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    share BOOLEAN NOT NULL DEFAULT FALSE,
    timezone VARCHAR(64) DEFAULT 'America/Caracas',
    language_code VARCHAR(16) DEFAULT 'es_VE',
    last_login_at TIMESTAMPTZ,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 6.3 res_groups y relación Many2many

```sql
CREATE TABLE IF NOT EXISTS odoo_ref.res_groups (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(128) NOT NULL UNIQUE,
    category VARCHAR(128),
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS odoo_ref.res_groups_users_rel (
    group_id BIGINT NOT NULL REFERENCES odoo_ref.res_groups(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES odoo_ref.res_users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, user_id)
);
```

### 6.4 Control de acceso estilo Odoo (ACL + reglas de registro)

```sql
CREATE TABLE IF NOT EXISTS odoo_ref.ir_model_access (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    group_id BIGINT REFERENCES odoo_ref.res_groups(id),
    perm_read BOOLEAN NOT NULL DEFAULT FALSE,
    perm_write BOOLEAN NOT NULL DEFAULT FALSE,
    perm_create BOOLEAN NOT NULL DEFAULT FALSE,
    perm_unlink BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS odoo_ref.ir_rule (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    model_name VARCHAR(128) NOT NULL,
    domain_filter JSONB NOT NULL DEFAULT '{}'::JSONB,
    perm_read BOOLEAN NOT NULL DEFAULT TRUE,
    perm_write BOOLEAN NOT NULL DEFAULT TRUE,
    perm_create BOOLEAN NOT NULL DEFAULT TRUE,
    perm_unlink BOOLEAN NOT NULL DEFAULT TRUE,
    global_rule BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

> `ir_model_access` implementa el RBAC por modelo (lectura/escritura/creación/eliminación por grupo) e `ir_rule` implementa el ABAC mediante `domain_filter` JSONB, replicando el patrón de reglas de registro de Odoo.

### 6.5 Servicios como productos Odoo

```sql
CREATE TABLE IF NOT EXISTS odoo_ref.product_template (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id BIGINT REFERENCES odoo_ref.product_category(id),
    uom_id BIGINT REFERENCES odoo_ref.uom_uom(id),
    name VARCHAR(255) NOT NULL,
    default_code VARCHAR(64),
    description TEXT,
    detailed_type VARCHAR(32) NOT NULL DEFAULT 'service'
        CHECK (detailed_type IN ('service','consu','product')),
    list_price NUMERIC(18,2) NOT NULL DEFAULT 0,
    currency_code CHAR(3) NOT NULL DEFAULT 'USD',
    sale_ok BOOLEAN NOT NULL DEFAULT TRUE,
    purchase_ok BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

> Los servicios logísticos (almacenaje, pesaje, inspección, consolidación, desconsolidación, transporte, etc.) se modelan como `product.template` con `detailed_type = 'service'`, reutilizando la normalización de catálogo de Odoo.

---

## 7. DDL de tablas propias (`marketplace`)

### 7.1 Proveedor

```sql
CREATE TABLE IF NOT EXISTS marketplace.marketplace_provider (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    partner_id BIGINT REFERENCES odoo_ref.res_partner(id),
    provider_type VARCHAR(40) NOT NULL
        CHECK (provider_type IN ('agd','carrier','customs_agent','consolidator',
            'shipping_line','port_operator','insurer','inspection','complementary')),
    legal_name VARCHAR(255) NOT NULL,
    trade_name VARCHAR(255),
    tax_id VARCHAR(64),
    slug VARCHAR(255) NOT NULL UNIQUE,
    status VARCHAR(24) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','verified','suspended','rejected','inactive')),
    rating_average NUMERIC(3,2) NOT NULL DEFAULT 0
        CHECK (rating_average BETWEEN 0 AND 5),
    rating_count INTEGER NOT NULL DEFAULT 0,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);
```

> El proveedor referencia a `odoo_ref.res_partner` (Many2one estilo Odoo), pero añade los campos propios del marketplace: tipo de proveedor, estado de verificación y reputación.

### 7.2 Servicio logístico

```sql
CREATE TABLE IF NOT EXISTS marketplace.marketplace_logistics_service (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    provider_id BIGINT NOT NULL REFERENCES marketplace.marketplace_provider(id),
    category_id BIGINT NOT NULL REFERENCES marketplace.marketplace_service_category(id),
    odoo_product_tmpl_id BIGINT REFERENCES odoo_ref.product_template(id),
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    service_scope JSONB NOT NULL DEFAULT '{}'::JSONB,
    sla_minutes INTEGER,
    requires_sidunea_reference BOOLEAN NOT NULL DEFAULT FALSE,
    requires_documents BOOLEAN NOT NULL DEFAULT FALSE,
    published BOOLEAN NOT NULL DEFAULT FALSE
);
```

> Cada servicio enlaza opcionalmente con su `product.template` Odoo (`odoo_product_tmpl_id`) para reutilizar precios y unidades, y declara su SLA, si requiere referencia SIDUNEA y si requiere documentos.

### 7.3 Referencia SIDUNEA (no oficial por diseño)

```sql
CREATE TABLE IF NOT EXISTS marketplace.marketplace_sidunea_reference (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by BIGINT,
    updated_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    import_operation_id BIGINT
        REFERENCES marketplace.marketplace_import_operation(id) ON DELETE CASCADE,
    export_operation_id BIGINT
        REFERENCES marketplace.marketplace_export_operation(id) ON DELETE CASCADE,
    reference_type VARCHAR(32) NOT NULL
        CHECK (reference_type IN ('manifest','bl','dva','dua','channel',
            'assessment','payment','release','exit_pass','closure')),
    reference_number VARCHAR(128),
    status_code VARCHAR(64) NOT NULL,
    source_description VARCHAR(255) NOT NULL
        DEFAULT 'Registro manual o evidencia documental',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    recorded_by BIGINT REFERENCES odoo_ref.res_users(id),
    evidence_attachment_id BIGINT REFERENCES odoo_ref.ir_attachment(id),
    payload JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_official BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT sidunea_reference_not_official CHECK (is_official = FALSE),
    CONSTRAINT sidunea_ref_one_operation
        CHECK ((import_operation_id IS NOT NULL)::INT
             + (export_operation_id IS NOT NULL)::INT = 1)
);
```

> Dos constraints garantizan las reglas de negocio centrales: `sidunea_reference_not_official` impide marcar una referencia como oficial, y `sidunea_ref_one_operation` obliga a que la referencia pertenezca a una importación **o** una exportación, nunca a ambas.

---

## 8. Correspondencia con documentos maestros SIDUNEA

| Documento maestro | Tablas |
|---|---|
| BL / Conocimiento de embarque | `marketplace_bl_reference`, `marketplace_container_reference`, `marketplace_customs_document` |
| Manifiesto de carga | `marketplace_manifest_reference`, `marketplace_bl_reference` |
| DUA / SAD | `marketplace_dec_head`, `marketplace_dec_item`, `marketplace_sidunea_reference` |
| DVA / Valoración | `marketplace_dva_reference`, `marketplace_customs_document` |
| ARR / Acta de recepción AGD | `marketplace_reception_act`, `marketplace_reception_act_line` |
| P-SAL / Pase de salida | `marketplace_exit_pass`, `marketplace_gate_control` |
| Validación documental | `marketplace_document_checklist`, `marketplace_document_validation`, `marketplace_document_observation` |
| Auditoría cruzada | `marketplace_cross_audit`, `marketplace_audit_log`, `marketplace_sidunea_status_log` |

---

## 9. Modelo entidad-relación (resumen)

```mermaid
erDiagram
    res_users ||--o{ res_groups_users_rel : posee
    res_groups ||--o{ res_groups_users_rel : agrupa
    res_partner ||--o{ res_users : identifica
    res_partner ||--o{ marketplace_provider : representa

    marketplace_provider ||--o{ marketplace_logistics_service : ofrece
    marketplace_service_category ||--o{ marketplace_logistics_service : clasifica

    marketplace_import_operation ||--o{ marketplace_sidunea_reference : referencia
    marketplace_export_operation ||--o{ marketplace_sidunea_reference : referencia
    marketplace_import_operation ||--o{ marketplace_reception_act : recibe
    marketplace_reception_act ||--o{ marketplace_reception_act_line : detalla
    marketplace_reception_act ||--o{ marketplace_agd_inventory : crea
    marketplace_agd_inventory ||--o{ marketplace_agd_inventory_movement : mueve

    marketplace_quotation ||--o{ marketplace_quotation_line : contiene
    marketplace_logistics_order ||--o{ marketplace_logistics_order_line : contiene
    marketplace_logistics_order ||--o{ marketplace_provider_suborder : divide
    marketplace_logistics_order ||--o{ marketplace_invoice_reference : factura
    marketplace_logistics_order ||--o{ marketplace_commission_line : genera
    marketplace_commission_line ||--o{ marketplace_payout : liquida

    marketplace_import_operation ||--o{ marketplace_cross_audit : audita
    marketplace_import_operation ||--o{ marketplace_audit_log : registra
```

---

## 10. Roles de base de datos (PostgreSQL)

Se crean roles separados para migraciones, API, reportes y auditoría, siguiendo el principio de mínimo privilegio:

```sql
CREATE ROLE marketplace_migrator NOLOGIN;
CREATE ROLE marketplace_api NOLOGIN;
CREATE ROLE marketplace_readonly NOLOGIN;
CREATE ROLE marketplace_auditor NOLOGIN;

GRANT USAGE ON SCHEMA odoo_ref, marketplace TO marketplace_api;
GRANT SELECT, INSERT, UPDATE, DELETE
    ON ALL TABLES IN SCHEMA marketplace TO marketplace_api;
GRANT SELECT ON ALL TABLES IN SCHEMA odoo_ref TO marketplace_api;

GRANT SELECT ON ALL TABLES IN SCHEMA odoo_ref, marketplace TO marketplace_readonly;

GRANT SELECT ON marketplace.marketplace_audit_log,
                marketplace.marketplace_cross_audit,
                marketplace.marketplace_sidunea_status_log
TO marketplace_auditor;
```

> Estos roles de base de datos son distintos de los roles funcionales del producto (`Rules.md`): aquí se controla qué puede tocar cada componente técnico (migrador, API, solo lectura, auditor), mientras que el RBAC/ABAC del producto se controla en `ir_model_access` e `ir_rule`.

---

## 11. Recomendaciones PostgreSQL

- Crear roles separados para migraciones, API, reportes y auditoría (sección 10).
- Aplicar **Row Level Security** cuando el sistema sea multiempresa, alineado con las reglas ABAC.
- Restringir cambios directos en las tablas de gobernanza SIDUNEA referencial.
- Usar `pg_stat_statements` para monitoreo de consultas.
- Mantener respaldos y pruebas de restauración periódicas.
- Cifrar secretos y proteger archivos sensibles en storage externo.
- Evitar consultas sin índices sobre inventario, documentos y auditoría.

---

## 12. Orden sugerido de implementación

1. Extensiones y esquemas.
2. Referencias Odoo autónomas (`odoo_ref`).
3. Usuarios, grupos y permisos (`res_users`, `res_groups`, `ir_model_access`, `ir_rule`).
4. Proveedores y servicios.
5. Cotizador, carrito y órdenes.
6. Operaciones de importación y exportación.
7. AGD, zonas, ubicaciones e inventario.
8. Transporte y gates.
9. Documentos SIDUNEA referenciales.
10. Pagos, comisiones y liquidaciones.
11. Dashboards, SEO y configuración.
12. Auditoría, índices, vistas y pruebas.

---

## 13. Resultado

El modelo incorpora referencias normalizadas inspiradas en Odoo (`odoo_ref`), lógica comercial propia del marketplace, gestión AGD y WMS, soporte TOS y transporte, documentos maestros SIDUNEA referenciales, gobernanza documental, pagos/comisiones/liquidaciones, dashboards/SEO/búsqueda/auditoría, y una separación total frente a Odoo y SIDUNEA.

**Este diseño no crea ninguna integración directa con Odoo ni con SIDUNEA.** El estilo Odoo es una convención de modelado, no una dependencia; y los registros SIDUNEA son referenciales y nunca oficiales.
