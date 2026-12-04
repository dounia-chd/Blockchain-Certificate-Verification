# Exécute database/init_certificat.sql (création base « certificat » + tables)
# Usage : depuis la racine du dépôt
#   powershell -ExecutionPolicy Bypass -File database/setup-certificat.ps1
# Ou avec utilisateur root MySQL :
#   powershell -File database/setup-certificat.ps1 -MysqlUser root

param(
  [string]$MysqlBin = "mysql",
  [string]$MysqlUser = "root"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$sqlPath = Join-Path $PSScriptRoot "init_certificat.sql"

if (-not (Test-Path $sqlPath)) {
  Write-Error "Fichier introuvable : $sqlPath"
}

Write-Host "Application de $sqlPath avec $MysqlBin -u $MysqlUser (mot de passe demandé)..."
Get-Content -Raw -Encoding UTF8 $sqlPath | & $MysqlBin -u $MysqlUser -p
if ($LASTEXITCODE -ne 0) {
  Write-Error "mysql a retourné le code $LASTEXITCODE"
}
Write-Host "Terminé. Configurez Backend-node/.env : BCV_MYSQL_DB=certificat, BCV_MYSQL_USER=certificat, BCV_MYSQL_PWD=certificat_pwd (ou vos valeurs)."
