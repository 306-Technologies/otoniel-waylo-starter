#!/bin/sh
# Runs migrations first when RUN_MIGRATIONS=true. Set it on exactly one server
# instance per tenant, never on the worker, so two containers don't migrate at once.
# Only safe link and search changes run. A release that deletes or changes a link
# needs `medusa db:migrate --execute-all-links` run once from the new image.
set -eu

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "[entrypoint] running medusa db:migrate"
  ./node_modules/.bin/medusa db:migrate --execute-safe-links --execute-safe-search
fi

exec "$@"
