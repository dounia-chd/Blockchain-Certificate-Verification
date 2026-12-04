#!/usr/bin/env bash
# Crée la base « certificat » (voir init_certificat.sql)
# Usage : ./database/setup-certificat.sh
#   ou    bash database/setup-certificat.sh root

set -euo pipefail
ROOT_USER="${1:-root}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SQL_FILE="${SCRIPT_DIR}/init_certificat.sql"

echo "Exécution de ${SQL_FILE} avec mysql -u ${ROOT_USER} -p ..."
mysql -u "${ROOT_USER}" -p < "${SQL_FILE}"
echo "Terminé. Dans Backend-node/.env : BCV_MYSQL_DB=certificat, BCV_MYSQL_USER=certificat, BCV_MYSQL_PWD=certificat_pwd"
