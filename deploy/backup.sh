#!/usr/bin/env bash
# Back up Ductila's database: a compressed pg_dump, kept for BACKUP_KEEP_DAYS days (default 14) in
# BACKUP_DIR (default ~/backups/ductila). Nothing leaves the server.
#
#   deploy/backup.sh               dump now
#   deploy/backup.sh --check FILE  restore FILE into a throwaway Postgres and count the rows
#
# deploy.sh runs it before every migration; cron runs it every night (deploy/README.md).
set -euo pipefail
cd "$(dirname "$0")"
dir="${BACKUP_DIR:-$HOME/backups/ductila}"
keep="${BACKUP_KEEP_DAYS:-14}"
image="postgres:17-alpine@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73"

check() {
  local file="$1" name="ductila-restore-check-$$"
  docker run -d --rm --name "$name" -e POSTGRES_PASSWORD=check -e POSTGRES_USER=ductila -e POSTGRES_DB=ductila "$image" >/dev/null
  # shellcheck disable=SC2064
  trap "docker rm -f -v $name >/dev/null 2>&1 || true" RETURN EXIT
  # Over TCP: while the image creates the database its temporary server listens only on the socket.
  for _ in $(seq 1 30); do
    docker exec "$name" pg_isready -h 127.0.0.1 -U ductila -d ductila >/dev/null 2>&1 && break
    sleep 1
  done
  gunzip -c "$file" | docker exec -i "$name" psql -q -h 127.0.0.1 -U ductila -d ductila -v ON_ERROR_STOP=1 >/dev/null
  docker exec "$name" psql -h 127.0.0.1 -U ductila -d ductila -tAc \
    "select 'user ' || count(*) from \"user\"
     union all select 'progress ' || count(*) from progress
     union all select 'replay ' || count(*) from replay"
  echo "restore check ok: $file"
}

if [ "${1:-}" = "--check" ]; then
  check "${2:?usage: backup.sh --check FILE}"
  exit 0
fi

mkdir -p "$dir"
chmod 700 "$dir"
file="$dir/ductila-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
docker compose exec -T postgres pg_dump -U ductila -d ductila --no-owner | gzip -9 > "$file.partial"
mv "$file.partial" "$file"
chmod 600 "$file"
find "$dir" -name 'ductila-*.sql.gz' -mtime +"$keep" -delete
echo "backup: $file ($(du -h "$file" | cut -f1))"
