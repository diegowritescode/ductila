# Ductila documentation

Start with the document that matches what you need. Everything here is kept current with the code
([ADR-020](adr/ADR-020-documentation-in-the-repository.md)): a change that moves behaviour, schema,
configuration or operation updates these files in the same commit, and every page says what commit
it was checked against.

> Status on 2026-12-04: production at `https://ductila.deviego.xyz` runs `main` (pull requests up to
> #44): engine 0.9.0, the 16 scenarios and 5 sandbox templates, compare, replays with short links,
> the isometric view, accounts with a password or GitHub, the board of levels, the landing page, the
> embed and Strukt Lab. Pull request #45 (`h16/self-host`) moved production from Vercel and Neon to
> the owner's server on 2026-12-05: one Docker image behind the server's Traefik, with Postgres in
> its own container ([infrastructure.md](infrastructure.md), [deploy/README.md](../deploy/README.md)).

| I want to | Read |
|---|---|
| Use Ductila, not work on it | the app itself, [ductila.deviego.xyz](https://ductila.deviego.xyz), and its page on [what the simulation models](https://ductila.deviego.xyz/en/model) |
| Understand what Ductila is and how its parts fit | [architecture.md](architecture.md) |
| Follow a level, a comparison, a shared replay or an embed step by step | [flows.md](flows.md) |
| Call the API or change it | [api.md](api.md) |
| Know every table and who writes it | [database.md](database.md) |
| Deploy, migrate, roll back or run the checks | [infrastructure.md](infrastructure.md); the commands for the server: [deploy/README.md](../deploy/README.md) |
| See what is protected and how, and what is weak | [security.md](security.md) |
| Work on the code: layout, where a change goes, conventions | [repository.md](repository.md) |
| Know why something is the way it is, and who decided it | [adr/](adr/README.md): 28 records, ADR-001 to ADR-028 |
| See how the project got here | [history.md](history.md) |
| Read the plan it came from (Spanish) | [planning.md](planning.md): phases A to E, [00](00-contexto-fundador.md) to [05](05-mvp.md), [research/](research/), [experiments/](experiments/) |
| Know where the product is heading (Spanish) | [07-rumbo.md](07-rumbo.md): a Spanish-first architecture judge, decided 2026-12-05, from [06](06-correr-como-intento.md) and the [market research](research/F-mercado-y-diferenciacion.md); [08-ruta.md](08-ruta.md): one path through it, a lesson, its level and the real outage that uses it (2026-12-07); [09-jugar-sin-cuenta.md](09-jugar-sin-cuenta.md): exercises are played without an account, and the account is offered after the first pass (option C, decided 2026-12-07); since 2026-12-10 only a sample, one of each kind, and the rest with an account (section 8); [10-que-mas-construir.md](10-que-mas-construir.md): what else to build, 24 ideas weighed and an order, waiting for the owner's decision |
| Check the engine against a real system | [packages/lab/README.md](../packages/lab/README.md) and the [Lab page](https://ductila.deviego.xyz/en/lab) |
| Use the logo | [brand/README.md](../brand/README.md) |

Each part has its own README: [apps/web](../apps/web/README.md), [packages](../packages/README.md),
[packages/lab](../packages/lab/README.md), [tools](../tools/README.md),
[deploy](../deploy/README.md), [brand](../brand/README.md).

The planning documents (`00` to `07`, `research/`, `experiments/`) and ADR-001 to ADR-018 are in
Spanish and describe what was thought then; they are not rewritten. Where the product went another
way, the newer page or record says so. The notes behind each real incident exercise
([research/incidents/](research/incidents/)) are in English, from H109 on.

**Words used throughout**

| Word | Meaning |
|---|---|
| Scenario | Anything you can play: a level, an incident, a challenge or a sandbox template. A starting model, traffic, a seed, an objective and the limits of what you may change ([ADR-007](adr/ADR-007-formato-escenarios.md)) |
| Level | One of the 10 scenarios that teach one idea each, in order |
| Incident | A simplified model of a failure a company described in public, with its source |
| Challenge | An interview question as a design; it must hold under variations, not only on one seed |
| Sandbox template | A working design to load and break freely |
| Model | The design as data: components, connections and their parameters, validated by Zod ([ADR-006](adr/ADR-006-formato-modelo.md)) |
| Component | A node of the model: client, CDN, load balancer, gateway, service, worker, database, cache, queue, external |
| Run | One simulation of a model under a scenario's traffic, with one seed |
| Seed | The number that fixes every random draw of a run ([ADR-004](adr/ADR-004-prng-subflujos.md)) |
| Objective, verdict | What a scenario asks (share of requests served, p99 latency) and whether a run met it ("It held" / "It did not hold") |
| Compare | A against B with the same traffic and the same random numbers, over 5 seeds |
| Design review | The report that names the likely cause of a failure and what the design's shape implies |
| Replay | A shared run: its design, its scenario and version (which fix traffic and seed), the engine version and the fingerprint, re-run by whoever opens it ([ADR-008](adr/ADR-008-replay-y-versionado.md)) |
| Fingerprint | A hash of a run's result; the server checks it before storing a replay |
| Engine version | `ENGINE_VERSION` in the engine; every shipped version is frozen in `packages/engine-archive` |
| Golden run | A fixed model and seed whose fingerprint must not change across browsers and systems ([ADR-010](adr/ADR-010-pruebas-doradas.md)) |
| Strukt Lab | The experiments that run the same setup on a real system and in the engine, and publish both |
| Isometric view | The 3D maquette of a model, of equal rank with the 2D canvas ([ADR-014](adr/ADR-014-vistas-isometrica-y-2d.md)) |
| Embed | The replay player inside another site, with attribution or a licence key ([ADR-017](adr/ADR-017-embed-licenciable.md)) |
| Strukt | The codename used during planning; it survives in package names (`@strukt/*`) |
