# tools

Scripts that check and preserve the engine and the app. They run from the repository root through
the scripts in the root `package.json`.

| Script | Command | What it does |
|---|---|---|
| [ci/local.mjs](ci/local.mjs) | `pnpm ci:local` | Every check on this machine: check, web build, API tests, end-to-end in Chromium, Firefox and WebKit, golden runs in three browsers, and a Linux arm64 leg in a container. Only a full run on a clean commit writes the commit status `ci/local` in GitHub ([ADR-021](../docs/adr/ADR-021-checks-run-locally.md)). Flags: `--no-linux`, `--amd64`, `--only=<check,...>`. |
| [golden/run.mjs](golden/run.mjs) | `pnpm golden:browsers` | Bundles the pinned cases and runs them in a Web Worker in Chromium, Firefox and WebKit; every fingerprint must match the recorded one ([ADR-010](../docs/adr/ADR-010-pruebas-doradas.md)). |
| [archive/freeze.mjs](archive/freeze.mjs) | `pnpm engine:freeze` | Freezes the current engine into `packages/engine-archive/versions` as one self-contained file, with the fingerprints that version produced, so old replays keep running on the version that made them ([ADR-008](../docs/adr/ADR-008-replay-y-versionado.md)). A published version is never frozen twice: change the behaviour, bump `ENGINE_VERSION`, then freeze. |
| [judge-test/ai.mjs](judge-test/ai.mjs) | `node tools/judge-test/ai.mjs prompts <dir>` and `judge <id> <answer.json>` | The AI part of the judge test ([E-14](../docs/experiments/E-14-prueba-del-juez.md), section 7): writes what a player sees for each of the 16 exercises, in Spanish, with no hints, lesson or reference solution, and judges an answer with the site's judge, printing the goal checks, the variations and the "Where it broke" card as a player reads them. Not part of any check. |

The production runbooks that use them are in [docs/infrastructure.md](../docs/infrastructure.md).
