#!/bin/sh
# Runs the Payload migrations first when RUN_MIGRATIONS=true. Set it on exactly
# one CMS instance per tenant, so two containers don't migrate at once.
set -eu

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "[entrypoint] running payload migrate"
  ./node_modules/.bin/payload migrate
fi

exec "$@"
