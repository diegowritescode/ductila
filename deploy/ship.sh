#!/usr/bin/env bash
# Deploy a commit to the server, from your machine: pnpm ship [commit] (default: HEAD).
#
# The commit must be on GitHub: the server clones the public repository the first time, checks the
# commit out and runs deploy/deploy.sh. Then the public health check is read.
#
#   DUCTILA_SSH_HOST   the SSH host (default aitera-vps, from ~/.ssh/config)
set -euo pipefail
host="${DUCTILA_SSH_HOST:-aitera-vps}"
sha="$(git rev-parse "${1:-HEAD}^{commit}")"
git fetch -q origin
[ -n "$(git branch -r --contains "$sha")" ] || { echo "$sha is not on GitHub yet: push it first" >&2; exit 1; }

echo "deploying ${sha:0:7} to $host"
# shellcheck disable=SC2087
ssh "$host" bash -s <<EOF
set -euo pipefail
[ -d ~/apps/ductila/.git ] || git clone -q https://github.com/diegowritescode/ductila.git ~/apps/ductila
cd ~/apps/ductila
git fetch -q origin
git checkout -q --detach "$sha"
deploy/deploy.sh "$sha"
EOF

site="$(ssh "$host" "grep '^SITE_HOST=' ~/apps/ductila/deploy/.env | cut -d= -f2")"
echo "https://$site/api/health: $(curl -s --max-time 15 "https://$site/api/health" || echo 'no answer')"
