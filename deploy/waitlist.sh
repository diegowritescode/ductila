#!/usr/bin/env bash
# The waitlist experiment's numbers and list, read on the server from your machine:
#   pnpm waitlist [report|csv|delete EMAIL]
# It runs scripts/waitlist.mjs in the migrate container (deploy/README.md, "The waitlist") and drops
# Node's warning about the module type of db.ts, which is harmless.
#
#   DUCTILA_SSH_HOST   the SSH host (default aitera-vps, from ~/.ssh/config)
set -euo pipefail
host="${DUCTILA_SSH_HOST:-aitera-vps}"
command="${1:-report}"
case "$command" in
  report|csv) arg="" ;;
  delete) arg="${2:?give the address to delete}"; [[ "$arg" =~ ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$ ]] || { echo "not an email: $arg" >&2; exit 1; } ;;
  *) echo "use report, csv or delete EMAIL" >&2; exit 1 ;;
esac
# The command and the address are checked above, and expand here on purpose.
# shellcheck disable=SC2029
ssh "$host" "cd ~/apps/ductila/deploy && docker compose --profile ops run --rm migrate node scripts/waitlist.mjs $command $arg" 2>&1 \
  | { grep -vE 'MODULE_TYPELESS_PACKAGE_JSON|Reparsing as ES module|add "type": "module"|node --trace-warnings|^ ?Container ' || true; }
