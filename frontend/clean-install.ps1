# Réinstalle les dépendances du frontend après suppression complète de node_modules.
# À lancer depuis le dossier frontend, ou : powershell -File clean-install.ps1
# Fermez d'abord : npm start, autres terminaux dans ce projet, et si besoin Cursor sur ce dossier.

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "Arrêt des processus node éventuels (libère les verrous sur node_modules)..."
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

if (Test-Path "node_modules") {
  Write-Host "Suppression de node_modules (rimraf gère mieux Windows que Remove-Item)..."
  npx --yes rimraf@5 node_modules
}

if (Test-Path "package-lock.json") {
  Remove-Item "package-lock.json" -Force
}

Write-Host "npm install..."
npm.cmd install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "OK. Lancez : npm.cmd start"
