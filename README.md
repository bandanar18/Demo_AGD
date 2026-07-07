# AGD 2.0 — Marketplace Logístico

Plataforma multi-proveedor que conecta importadores, exportadores, agencias aduanales, AGD, transportistas y operadores portuarios bajo gobernanza documental SIDUNEA referencial. Caso de aplicación: Puerto Cabello.

> **Stack:** React + React Query + Zustand + Zod · NestJS + TypeORM · PostgreSQL 15+
> **Sprint activo:** 00–01 (Fase 0 — Fundaciones)

---

## Estructura del repositorio

```
AGD 2.0/
├── backend/             NestJS + TypeORM (puerto 3000)
├── frontend/            React + Vite (puerto 5173)
├── db/
│   ├── migrations/      SQL idempotente y numerado (001…006)
│   └── seeds/           Datos de catálogo
├── scripts/             apply-migrations (PS1 + bash)
├── .github/workflows/   CI por paquete
├── docker-compose.yml   PostgreSQL 15 + pgAdmin
├── Plan.md              Roadmap y fases
├── Rules.md             RBAC/ABAC, máquinas de estado, semáforo, soft-lock
├── BD.md                Modelo de datos (95 tablas)
└── Design.md            Arquitectura, dashboards, API, eventos
```

---

## Setup local — Sprint 00

### 1. Variables de entorno

```powershell
Copy-Item .env.example .env
# edita .env con tus contraseñas
```

### 2. Levantar PostgreSQL

```powershell
docker compose up -d
```

PostgreSQL queda en `localhost:5432`, pgAdmin en `http://localhost:5050`.

### 3. Aplicar migraciones y seeds

PowerShell (Windows nativo):
```powershell
.\scripts\apply-migrations.ps1 -UseDocker
```

Bash / WSL / macOS / Linux:
```bash
./scripts/apply-migrations.sh --docker
```

Esto crea:
- Extensiones `pgcrypto`, `unaccent`
- Esquemas `odoo_ref` y `marketplace`
- Tablas de identidad, control de acceso, audit trail, feature flags
- Roles PostgreSQL (`marketplace_api`, `marketplace_readonly`, etc.)
- 47 grupos/roles funcionales en `res_groups` (Rules.md §3)
- Parámetros base en `ir_config_parameter` (semáforo, tolerancias, auth)
- Feature flags iniciales (todas las integraciones externas en `false`)

### 4. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run start:dev
```

API disponible en `http://localhost:3000/api/v1`.

Endpoints públicos:
- `GET  /health` — salud + ping a DB
- `POST /auth/register` — crea partner + user + asigna grupo `public.registered_unverified`
- `POST /auth/login` — emite access + refresh JWT
- `POST /auth/refresh` — rota refresh token

Endpoints autenticados (con `Authorization: Bearer …`):
- `POST /auth/me` — claims de sesión
- `POST /auth/logout` — revoca refresh token
- `GET  /users` — requiere `res.users.read`
- `GET  /groups` — requiere `res.groups.read`
- `GET  /config-params` — requiere `ir.config_parameter.read`

### 5. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

UI en `http://localhost:5173`.

---

## Credenciales Demo (Seed Data)

Se ha inyectado un set de datos de prueba para acceder a la plataforma desde diferentes roles.  
**Contraseña para todos:** `demo123`

| Rol | Correo | Función Principal |
|---|---|---|
| **Cliente B2B** | `cliente@demo.com` | Importador/Exportador. Ve órdenes, catálogo y facturas locales. |
| **Agente AGD** | `agente@agd.com` | Revisor de operaciones y expedientes documentales. |
| **Agente Aduanal** | `aduana@agd.com` | Oficial de SIDUNEA, valida información referencial. |
| **Operador Romana** | `romana@agd.com` | Uso del WMS, registra pesos de báscula en patio. |
| **Oficial Riesgos** | `riesgos@agd.com` | Auditor, visualiza alertas severas y desbloquea el inventario. |
| **Administrador** | `admin@agd.com` | Acceso maestro a toda la torre de control y métricas. |

---

## Hito Fase 0

> *Un usuario puede registrarse, autenticarse y el sistema aplica permisos por rol sin hardcoding.*

Verificación manual:

1. **Registro** — `POST /auth/register` con email + password ≥ 12 chars → devuelve access+refresh.
2. **Login** — `POST /auth/login` con mismas credenciales → devuelve access+refresh.
3. **Roles desde BD** — los roles del JWT vienen de `odoo_ref.res_groups_users_rel`, no del código.
4. **RBAC backend-first** — `GET /users` sin permiso → 403. Asignar grupo con `ir_model_access.perm_read=true` para `res.users` → 200.
5. **Audit trail** — toda mutación deja registro en `marketplace.marketplace_audit_log` (usuario, IP, correlation ID, antes/después).

---

## Convenciones

| Aspecto | Convención |
|---|---|
| Migraciones | `db/migrations/NNN_descripcion.sql`, idempotentes (`IF NOT EXISTS`, `ON CONFLICT`) |
| Validación | Zod en frontend y backend; mismo esquema lógico |
| Permisos | Decorador `@RequirePermission('modelo', 'read'/'write'/'create'/'unlink')` |
| Rutas públicas | Decorador `@Public()` |
| Audit trail | Automático para POST/PUT/PATCH/DELETE vía `AuditInterceptor` |
| Eventos | `EventEmitter2` global, claves `dominio.entidad.accion` (ver `Design.md §3.3`) |
| Cero hardcoding | Roles en `res_groups`, permisos en `ir_model_access`, parámetros en `ir_config_parameter`, flags en `marketplace.feature_flag` |

---

## Documentos maestros del proyecto

| Documento | Contenido |
|---|---|
| [Plan.md](Plan.md) | Plan maestro, 12 fases (Sprints 00–17), métricas, riesgos |
| [Rules.md](Rules.md) | Contrato de comportamiento: roles, RBAC/ABAC, máquinas de estado, semáforo |
| [BD.md](BD.md) | Modelo de datos completo (95 tablas) |
| [Design.md](Design.md) | Arquitectura técnica, dashboards, API, infraestructura |

---

## Próximos sprints

- **Sprint 02–03 (Fase 1):** identidad y actores — empresas, proveedores, verificación.
- **Sprint 04–05 (Fase 2):** catálogo de servicios y marketplace público.

Ver `Plan.md §8` para el detalle.
