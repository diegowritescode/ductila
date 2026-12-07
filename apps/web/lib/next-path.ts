/**
 * Where to go after signing in: only a path of this site is accepted, never an address someone put in a link.
 * A fragment is kept: a shared design travels in it (#d=...), and it must survive signing in. So does the place
 * a shared link names (?ref=..., ADR-027), and no other query.
 */
export function safeNext(next: string | undefined | null, fallback: string): string {
  if (!next || !/^\/[a-z]{2}(\/[A-Za-z0-9\-_/]*)?(\?ref=[a-z0-9][a-z0-9-]{0,31})?(#[A-Za-z0-9\-_.~=]*)?$/.test(next) || next.includes("//")) return fallback;
  return next;
}
