#!/usr/bin/env bash
# Build and run Ductila on the server, from a checkout of the repository. Idempotent.
#
#   deploy/deploy.sh <commit-sha>
#
# deploy/ship.sh runs it over SSH after checking out the commit. Steps: secrets (first time only),
# the image (skipped when this commit's image is already here, which makes a rollback quick), the
# database, a backup, the migration, the app. Every deploy is appended to deploy/history.log.
#
#   DUCTILA_BUILD_CPUS   cores the build may use (default 1: the server's other apps keep the rest)
set -euo pipefail
cd "$(dirname "$0")"

sha="${1:?usage: deploy.sh <commit-sha>}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "not a full commit SHA: $sha" >&2; exit 1; }
head="$(git rev-parse HEAD)"
[ "$head" = "$sha" ] || { echo "the checkout is at $head, not $sha: run git checkout --detach $sha first" >&2; exit 1; }
# Search engines are let in or kept out when the app is built (next.config.mjs), so the switch is
# part of the image: a change of ALLOW_INDEXING in deploy/.env builds a new one.
indexing="$( (grep '^ALLOW_INDEXING=' .env 2>/dev/null || true) | cut -d= -f2)"
tag="${sha:0:12}"
[ "$indexing" = 1 ] && tag="$tag-indexed"

# 1. Secrets, generated on this machine when empty. They never leave it.
umask 077
[ -f .env ] || { cp .env.example .env; echo "created deploy/.env; add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET for sign-in"; }
for name in POSTGRES_PASSWORD BETTER_AUTH_SECRET; do
  if grep -q "^$name=$" .env; then
    sed -i.bak -e "s|^$name=$|$name=$(openssl rand -hex 32)|" .env && rm -f .env.bak
    echo "generated $name"
  fi
done
chmod 600 .env

# 2. The image, built by a builder held to a share of the CPU and memory.
if ! docker image inspect "ductila-web:$tag" >/dev/null 2>&1; then
  builder=ductila-builder
  cpus="${DUCTILA_BUILD_CPUS:-1}"
  docker buildx inspect "$builder" >/dev/null 2>&1 || docker buildx create --name "$builder" \
    --driver docker-container --driver-opt "cpu-quota=$((cpus * 100000))" --driver-opt cpu-period=100000 \
    --driver-opt memory=3g >/dev/null
  docker buildx build --builder "$builder" --load --progress=plain --build-arg "ALLOW_INDEXING=$indexing" \
    -t "ductila-web:$tag" .. 2>&1 | tail -5
fi
sed -i.bak -e "s|^DUCTILA_TAG=.*|DUCTILA_TAG=$tag|" .env && rm -f .env.bak

# 3. The database, a backup of it, then the migration (every statement is "create ... if not exists").
docker compose up -d --wait postgres

./backup.sh
docker compose --profile ops run --rm migrate

# 4. The app. --wait returns when its health check passes.
docker compose up -d --wait --remove-orphans web postgres
docker compose ps --format 'table {{.Service}}\t{{.Status}}'

# 5. The record, and room on disk: the images of the last three deploys stay for a rollback.
printf '%s commit=%s image=%s by=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$sha" "$tag" "$(id -un)" >> history.log
tail -1 history.log
keep="$(awk '{sub("image=","",$3); print $3}' history.log | tail -3)"
for image in $(docker image ls ductila-web --format '{{.Tag}}'); do
  grep -qx "$image" <<<"$keep" || docker image rm "ductila-web:$image" >/dev/null 2>&1 || true
done
