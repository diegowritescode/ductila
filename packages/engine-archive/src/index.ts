/*
 * Engine archive (ADR-008). A replay records the engine version that made it. When the engine
 * moves on, the replay still has to show the same run, so every published version stays here as
 * one frozen file and is loaded by its number, in the browser and on the server alike.
 *
 * Frozen files are written by `pnpm engine:freeze` and never edited.
 */
import { CURRENT_ENGINE, type Engine } from "@strukt/engine";
import { FROZEN } from "./registry.ts";

/** The frozen versions, oldest first. */
export const ARCHIVED_VERSIONS: readonly string[] = Object.keys(FROZEN);

/** Whether a replay made with this version can be reproduced exactly. */
export function isArchived(version: string): boolean {
  return version === CURRENT_ENGINE.version || Object.hasOwn(FROZEN, version);
}

/** The frozen engine with that version number, as it was published. Null when it was never frozen. */
export async function frozenEngine(version: string): Promise<Engine | null> {
  if (!Object.hasOwn(FROZEN, version)) return null;
  const frozen = await FROZEN[version]!();
  return { version, simulate: frozen.simulate as Engine["simulate"] };
}

/** The engine a replay made with `version` runs on: the live source for the current version, a frozen file for an older one. */
export async function engineFor(version: string): Promise<Engine | null> {
  return version === CURRENT_ENGINE.version ? CURRENT_ENGINE : frozenEngine(version);
}
