# ============================================================================
# Aplica todas las migraciones SQL en db/migrations contra el PostgreSQL local
# (definido en .env raíz). Requiere psql en PATH o usar el contenedor Docker.
# Uso:
#   .\scripts\apply-migrations.ps1
#   .\scripts\apply-migrations.ps1 -UseDocker
# ============================================================================
[CmdletBinding()]
param(
    [switch]$UseDocker
)

$ErrorActionPreference = 'Stop'

$envFile = Join-Path $PSScriptRoot '..\.env'
if (-not (Test-Path $envFile)) {
    Write-Error ".env no encontrado en la raíz. Copia .env.example a .env y configura."
    exit 1
}

# Cargar variables del .env
Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.+?)\s*$') {
        Set-Item "env:$($Matches[1])" $Matches[2]
    }
}

$migrationsDir = Join-Path $PSScriptRoot '..\db\migrations'
$files = Get-ChildItem -Path $migrationsDir -Filter '*.sql' | Sort-Object Name

foreach ($file in $files) {
    Write-Host "Aplicando $($file.Name)..." -ForegroundColor Cyan

    if ($UseDocker) {
        Get-Content $file.FullName | docker exec -i agd_postgres `
            psql -U $env:POSTGRES_USER -d $env:POSTGRES_DB -v ON_ERROR_STOP=1
    } else {
        $env:PGPASSWORD = $env:POSTGRES_PASSWORD
        psql -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT `
             -U $env:POSTGRES_USER -d $env:POSTGRES_DB `
             -v ON_ERROR_STOP=1 -f $file.FullName
    }

    if ($LASTEXITCODE -ne 0) {
        Write-Error "Falló $($file.Name) con código $LASTEXITCODE"
        exit $LASTEXITCODE
    }
}

Write-Host "`nMigraciones aplicadas correctamente." -ForegroundColor Green
