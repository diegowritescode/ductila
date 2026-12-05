# Deploying Ductila to the server

Ductila runs on the owner's server, the SSH host `aitera-vps` (a Hostinger VPS in the United
States, 2 cores, 8 GB). The server already runs other projects with Docker Compose. One Traefik
container, from the AiteraLabs stack, is the only thing that publishes ports 80 and 443. It routes
each domain to its container on the Docker network `edge` and gets the certificates from Let's
Encrypt.

```mermaid
flowchart LR
  browser["Browser"] -->|"https://ductila.deviego.xyz"| traefik["Traefik<br/>(AiteraLabs stack, network edge)"]
  traefik --> web["web<br/>next start, port 3000"]
  web --> pg[("postgres 17<br/>network ductila_internal")]
  cron["cron, 03:25 UTC"] --> backup["deploy/backup.sh"] --> pg
```

| File | What it does |
|---|---|
| [`../Dockerfile`](../Dockerfile) | One image: builds the app, keeps production dependencies, runs `next start` as the user `node` |
| [`compose.yml`](compose.yml) | `web` (behind Traefik), `postgres` (only on the internal network), `migrate` (profile `ops`) |
| [`.env.example`](.env.example) | The variables of `deploy/.env`, which exists only on the server |
| [`deploy.sh`](deploy.sh) | Runs on the server: secrets, image, database, backup, migration, app, record |
| [`ship.sh`](ship.sh) | Runs on your machine (`pnpm ship`): checks the commit is on GitHub, then runs `deploy.sh` over SSH |
| [`backup.sh`](backup.sh) | A compressed `pg_dump`, kept 14 days in `~/backups/ductila`; `--check FILE` restores one into a throwaway Postgres |

On the server everything lives in `~/apps/ductila`, a clone of the public repository. `deploy/.env`
(mode 600), `deploy/history.log` and the backups never enter git.

## Deploy a version

After the pull request is merged:

```bash
git checkout main && git pull
pnpm ship            # or: pnpm ship <commit>
```

`ship.sh` refuses a commit that is not on GitHub. On the server, `deploy.sh`:

1. Generates `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET` if they are empty in `deploy/.env`.
2. Builds the image `ductila-web:<first 12 characters of the commit>`, unless it is already there.
   The build runs in a buildx builder held to 1 core and 3 GB (`DUCTILA_BUILD_CPUS` changes the
   cores), so the other apps on the server keep a core. A first build takes several minutes.
3. Starts Postgres, backs it up, runs the migration (every statement is `create … if not exists`).
4. Starts the app and waits for its health check.
5. Appends a line to `deploy/history.log` and keeps the images of the last three deploys.

Nothing deploys by itself: a merge to `main` changes nothing on the server until `pnpm ship` runs.

## Roll back

```bash
pnpm ship <earlier commit>
```

The images of the last three deploys stay on the server, so a rollback to one of them does not
build. Migrations only add tables and columns, so the older app runs on the newer schema. To undo
data, restore a backup (below).

## Check

```bash
curl -s https://ductila.deviego.xyz/api/health
ssh aitera-vps 'cd ~/apps/ductila/deploy && docker compose ps && docker compose logs --tail 50 web'
ssh aitera-vps 'tail -5 ~/apps/ductila/deploy/history.log'
```

`/api/health` answers `{"ok":true,"accounts":true,"database":"ready",…}` when the database is
reachable and migrated.

## The E-12 study

The study's answers ([ADR-025](../docs/adr/ADR-025-the-e12-study-in-the-product.md),
[E-12, section 11](../docs/experiments/E-12-ciudad-y-lecciones.md#11-protocolo-de-la-prueba)) are
read with `scripts/study.mjs`, run in the `migrate` container, which has the image and the database:

```bash
ssh aitera-vps 'cd ~/apps/ductila/deploy && docker compose --profile ops run --rm migrate node scripts/study.mjs report'
ssh aitera-vps 'cd ~/apps/ductila/deploy && docker compose --profile ops run --rm migrate node scripts/study.mjs csv' > e12.csv
ssh aitera-vps 'cd ~/apps/ductila/deploy && docker compose --profile ops run --rm migrate node scripts/study.mjs delete K7P2QX'
```

`report` prints each version and stratum and what the criteria say; `csv` one line per session;
`delete` removes the answers of the person who was shown that code. Node prints a warning about the
module type of `db.ts` first; it is harmless, as in the migration.

## Backups

`deploy.sh` backs up before every migration, and cron backs up every night:

```bash
# crontab -e on the server
25 3 * * * $HOME/apps/ductila/deploy/backup.sh >> $HOME/backups/ductila/backup.log 2>&1
```

Check that a backup restores:

```bash
ssh aitera-vps '~/apps/ductila/deploy/backup.sh --check "$(ls -t ~/backups/ductila/ductila-*.sql.gz | head -1)"'
```

Restore one into production (this replaces the data):

```bash
ssh aitera-vps
cd ~/apps/ductila/deploy
docker compose stop web
docker compose exec -T postgres psql -U ductila -d postgres -c 'drop database ductila' -c 'create database ductila owner ductila'
gunzip -c ~/backups/ductila/ductila-<time>.sql.gz | docker compose exec -T postgres psql -q -U ductila -d ductila -v ON_ERROR_STOP=1
docker compose start web
```

The backups stay on the server. Copying them off the server, encrypted, is not set up yet (zyrcle's
`deploy/offsite.sh` on the same server does it and can be copied).

## First setup, and the move from Vercel

Done once, in this order. Until step 5 the public site keeps running on Vercel.

1. **Clone and prepare the variables** (on the server):

   ```bash
   git clone https://github.com/diegowritescode/ductila.git ~/apps/ductila
   cd ~/apps/ductila/deploy && cp .env.example .env && chmod 600 .env
   mkdir -p ~/backups/ductila && chmod 700 ~/backups/ductila
   ```

2. **GitHub sign-in.** In the GitHub OAuth App of Ductila (callback
   `https://ductila.deviego.xyz/api/auth/callback/github`, unchanged), generate a new client secret.
   Write `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` into `deploy/.env` on the server, by hand:
   the secret never goes through a chat or the repository. Also copy any optional variable the
   Vercel project has (`PRIVACY_CONTACT`, `DUCTILA_EMBED_LICENCES`).

3. **The old data.** In the Neon console, copy the database's **direct** connection string (the host
   without `-pooler`) and save it on the server:

   ```bash
   nano ~/apps/ductila/deploy/neon.url    # paste, save
   chmod 600 ~/apps/ductila/deploy/neon.url
   ```

   The first deploy copies that database's schema `public` (the app's tables; Neon's own schema
   stays behind) into the new one, in one transaction, and deletes the
   file. It refuses when the new database already has tables. What is written on Vercel after
   this copy and before step 5 is not carried over.

4. **First deploy and test** (from your machine):

   ```bash
   pnpm ship <commit>
   curl -sk --resolve ductila.deviego.xyz:443:2.25.188.131 https://ductila.deviego.xyz/api/health
   ```

   `-k` because Traefik cannot get the certificate until the domain points at the server.

5. **DNS** (Hostinger, zone `deviego.xyz`): delete the CNAME `ductila`, add an A record `ductila`
   → `2.25.188.131`, TTL 300. Do not touch `*` or `@`.

6. **Certificate.** When `dig +short ductila.deviego.xyz @1.1.1.1` answers `2.25.188.131`, make
   Traefik ask Let's Encrypt again, then check:

   ```bash
   ssh aitera-vps 'cd ~/apps/ductila/deploy && docker compose up -d --force-recreate web'
   curl -s https://ductila.deviego.xyz/api/health
   ```

   Then sign in with GitHub, solve a level and reload: the progress must still be there.

7. **Vercel.** In the Vercel project: remove the domain `ductila.deviego.xyz` and disconnect the Git
   repository, so merges stop building there. Keep the project and the Neon database for a week as
   a way back (point the CNAME at Vercel again; data written on the server meanwhile would stay on
   the server). Then delete both.

8. **Backups.** Add the cron line from [Backups](#backups).
