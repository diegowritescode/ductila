# ADR-021 · The checks run on the owner's machine, not on GitHub Actions

- **Status:** Accepted (2026-12-03), recorded 2026-12-04
- **Decided by:** Diego ("no voy a pagar el CI de github, busquemos alguna opcion local mejor, o
  hacemos un script que tu puedas ejecutar para prescindir de ese CI de github"). Claude wrote the
  script (commit `185f412`).
- **Related:** [ADR-010](ADR-010-pruebas-doradas.md), [ADR-020](ADR-020-documentation-in-the-repository.md)

## Context
The GitHub Actions workflow ran type checks, unit and API tests, end-to-end tests in three browsers
and the golden runs on several engines. With a private repository, its minutes cost money, and the
owner would not pay for them.

## Decision
- `pnpm ci:local` ([tools/ci/local.mjs](../../tools/ci/local.mjs)) runs every check on the owner's
  Mac: check, web build, API tests, end-to-end in Chromium, Firefox and WebKit, golden runs in three
  browsers, and a Linux arm64 leg in a container. The API and end-to-end checks get a database of
  their own for the run.
- Only a full run on a clean commit writes its result on the commit in GitHub, as the commit status
  `ci/local`. A partial or dirty run is never published.
- It runs before the owner is asked to merge a pull request.

## Consequences
- The checks are as strict as before, but nothing runs on a push by itself: a pull request is
  checked when someone runs the script.
- The README shows no CI badge from Actions; it would describe a workflow that no longer runs.
- Going public does not change this decision by itself: public repositories get Actions minutes for
  free, and moving back would take a new record.
