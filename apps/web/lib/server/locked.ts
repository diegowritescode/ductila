import { isOpen, type Opening } from "../open.ts";
import { backendEnabled } from "./env.ts";

/** Whether this is a visitor without an account where accounts are on (09, amendment of 2026-12-10). */
export async function isVisitor(): Promise<boolean> {
  if (!backendEnabled) return false;
  return (await (await import("./session.ts")).sessionEmail()) === null;
}

/**
 * Whether this visitor meets the account's door here: accounts are on, nobody is signed in, and it is not one of the
 * few things open to anyone. Where accounts are off, everything is open.
 */
export async function lockedFor(o: Opening): Promise<boolean> {
  return !isOpen(o.kind, o.id) && (await isVisitor());
}
