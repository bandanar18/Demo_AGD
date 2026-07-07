#!/usr/bin/env bash
# ============================================================================
# Aplica todas las migraciones SQL en db/migrations contra el PostgreSQL local.
# Uso:
#   ./scripts/apply-migrations.sh              # psql nativo
#   ./scripts/apply-migrations.sh --docker     # vía contenedor agd_postgres
# ============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env"

if [[ ! -f "$ENV_FILE" ]]; then
    echo "ERROR: .env no encontrado. Copia .env.example a .env y configura." >&2
    exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

USE_DOCKER=0
if [[ "${1:-}" == "--docker" ]]; then
    USE_DOCKER=1
fi

for f in "$ROOT_DIR"/db/migrations/*.sql; do
    name="$(basename "$f")"
    echo "Aplicando $name..."
    if [[ "$USE_DOCKER" -eq 1 ]]; then
        docker exec -i agd_postgres \
            psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 < "$f"
    else
        PGPASSWORD="$POSTGRES_PASSWORD" psql \
            -h "$POSTGRES_HOST" -p "$POSTGRES_PORT" \
            -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
            -v ON_ERROR_STOP=1 -f "$f"
    fi
done

echo "Migraciones aplicadas correctamente."
