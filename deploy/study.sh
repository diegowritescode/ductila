#!/usr/bin/env bash
# The E-12 study's answers, read on the server from your machine:
#   pnpm study [report|csv|delete CODE|grant EMAIL|revoke EMAIL]
# It runs scripts/study.mjs in the migrate container (deploy/README.md, "The E-12 study") and drops
# Node's warning about the module type of db.ts, which is harmless.
#
#   DUCTILA_SSH_HOST   the SSH host (default aitera-vps, from ~/.ssh/config)
set -euo pipefail
host="${DUCTILA_SSH_HOST:-aitera-vps}"
command="${1:-report}"
case "$command" in
  report|csv) arg="" ;;
  delete) arg="${2:?give the six-character code the person was shown}"; [[ "$arg" =~ ^[A-Z2-9]{6}$ ]] || { echo "not a code: $arg" >&2; exit 1; } ;;
  grant|revoke) arg="${2:?give the email the account signs in with}"; [[ "$arg" =~ ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$ ]] || { echo "not an email: $arg" >&2; exit 1; } ;;
  *) echo "use report, csv, delete CODE, grant EMAIL or revoke EMAIL" >&2; exit 1 ;;
esac
# The command and the code are checked above, and expand here on purpose.
# shellcheck disable=SC2029
ssh "$host" "cd ~/apps/ductila/deploy && docker compose --profile ops run --rm migrate node scripts/study.mjs $command $arg" 2>&1 \
  | { grep -vE 'MODULE_TYPELESS_PACKAGE_JSON|Reparsing as ES module|add "type": "module"|node --trace-warnings|^ ?Container ' || true; }
