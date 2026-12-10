import { isOpen, type Opening } from "../open.ts";
import { backendEnabled } from "./env.ts";

/**
 * Whether this visitor meets the account's door here (09, amendment of 2026-12-10): accounts are on, nobody is signed
 * in, and it is not one of the few things open to anyone. Where accounts are off, everything is open.
 */
export async function lockedFor(o: Opening): Promise<boolean> {
  if (!backendEnabled || isOpen(o.kind, o.id)) return false;
  return (await (await import("./session.ts")).sessionEmail()) === null;
}
