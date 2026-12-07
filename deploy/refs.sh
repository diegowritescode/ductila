#!/usr/bin/env bash
# Where exercise links were shared (ADR-027), read on the server from your machine: pnpm refs
# It runs scripts/refs.mjs in the migrate container (deploy/README.md, "Shared exercise links") and drops
# Node's warning about the module type of db.ts, which is harmless.
#
#   DUCTILA_SSH_HOST   the SSH host (default aitera-vps, from ~/.ssh/config)
set -euo pipefail
host="${DUCTILA_SSH_HOST:-aitera-vps}"
ssh "$host" "cd ~/apps/ductila/deploy && docker compose --profile ops run --rm migrate node scripts/refs.mjs" 2>&1 \
  | { grep -vE 'MODULE_TYPELESS_PACKAGE_JSON|Reparsing as ES module|add "type": "module"|node --trace-warnings|^ ?Container ' || true; }
