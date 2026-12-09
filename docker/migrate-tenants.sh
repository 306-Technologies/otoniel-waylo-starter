#!/bin/sh
# Runs migrations for several tenant databases, one at a time, with this image's code.
#   migrate-tenants <file>
# Each line of <file> is `<tenant_id> <database_url>`; blank lines and lines starting with # are skipped. Pull the file
# from the secrets store into a temporary path and delete it afterwards; never commit it.
# Stops at the first failure, so later tenants stay on the previous schema, which the previous release still runs on.
# Database URLs are never printed.
set -eu

if [ "$#" -ne 1 ] || [ ! -r "$1" ]; then
  echo "usage: migrate-tenants <file with one '<tenant_id> <database_url>' per line>" >&2
  exit 2
fi

MEDUSA="${MEDUSA_BIN:-./node_modules/.bin/medusa}"
done_count=0

while read -r tenant url rest; do
  case "$tenant" in ''|'#'*) continue ;; esac
  if [ -z "${url:-}" ] || [ -n "${rest:-}" ]; then
    echo "[migrate-tenants] ${tenant}: expected '<tenant_id> <database_url>'" >&2
    exit 1
  fi
  echo "[migrate-tenants] ${tenant}: migrating"
  if ! DATABASE_URL="$url" TENANT_ID="$tenant" "$MEDUSA" db:migrate --execute-safe-links --execute-safe-search </dev/null; then
    echo "[migrate-tenants] ${tenant}: failed after ${done_count} tenant(s) migrated; later tenants were not touched" >&2
    exit 1
  fi
  done_count=$((done_count + 1))
  echo "[migrate-tenants] ${tenant}: done"
done < "$1"

echo "[migrate-tenants] ${done_count} tenant(s) migrated"
