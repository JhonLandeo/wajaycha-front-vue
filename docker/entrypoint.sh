#!/usr/bin/env bash
#
# Container entrypoint for the Vite dev server.
#
# node_modules lives on a named volume rather than in the bind mount: native
# addons compiled for the host would not necessarily run in this image, and
# reinstalling over the host tree would break the host's own tooling.

set -euo pipefail

log() {
  printf '[entrypoint] %s\n' "$1" >&2
}

cd /app

if [[ ! -d node_modules/.bin ]]; then
  log 'node_modules is empty — running npm ci (first boot is slow).'
  npm ci
else
  log 'node_modules present — skipping npm ci.'
fi

log "starting: $*"
exec "$@"
