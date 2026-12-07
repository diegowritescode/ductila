/*
 * The waitlist experiment (07, section 5, experiment 1; ADR-026): four messages, one at random per visit, and
 * a list of addresses that agreed to hear when the exercise library opens. Shared by the page, the API and
 * scripts/waitlist.mjs, so relative imports only.
 */

/** The four messages, in the order 07 lists them. The id is stored; the words live in waitlist-text.ts. */
export const VARIANTS = ["judge", "incidents", "simplest", "interview"] as const;
export type Variant = (typeof VARIANTS)[number];
export const isVariant = (x: unknown): x is Variant => typeof x === "string" && (VARIANTS as readonly string[]).includes(x);

/**
 * Where a visit came from, when the shared link says so (`?ref=sysarmy`): lowercase letters, digits and
 * hyphens, at most 32. It names a place, never a person.
 */
export const isRef = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9][a-z0-9-]{0,31}$/.test(x);

/**
 * The version of the authorization a person accepts. Stored with the address, as Ley 1581 asks for proof.
 * "waitlist-2026-12-06": to hear when the exercise library opens. "waitlist-2026-12-07": to hear when the
 * paid plan opens, with its founder's price. Each address is written to only for what its version says.
 */
export const CONSENT_VERSION = "waitlist-2026-12-07";

/** How long an address is kept when nobody asks to delete it. */
export const RETENTION_MONTHS = 24;

/** A plausible address: something, one @, a domain with a dot. The list sends nothing yet, so nothing is checked by email. */
export function normalEmail(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const email = x.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export type WaitlistBody =
  | { kind: "visit"; variant: Variant; locale: string; ref: string | null }
  | { kind: "signup"; variant: Variant; locale: string; ref: string | null; assigned: "random" | "link"; email: string; trap: boolean };

/**
 * Reads what the page sends. A signup needs the authorization ticked. `website` is a field people do not
 * see: a form that fills it was filled by a program.
 */
export function parseWaitlist(body: unknown, locales: readonly string[]): WaitlistBody | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!isVariant(b.variant) || typeof b.locale !== "string" || !locales.includes(b.locale)) return null;
  if (b.ref !== undefined && b.ref !== null && !isRef(b.ref)) return null;
  const ref = isRef(b.ref) ? b.ref : null;
  if (b.kind === "visit") return { kind: "visit", variant: b.variant, locale: b.locale, ref };
  if (b.kind !== "signup" || b.consent !== true || (b.assigned !== "random" && b.assigned !== "link")) return null;
  const email = normalEmail(b.email);
  if (!email) return null;
  return { kind: "signup", variant: b.variant, locale: b.locale, ref, assigned: b.assigned, email, trap: typeof b.website === "string" && b.website !== "" };
}

/** The signal fixed before measuring (F, "Seis experimentos baratos", experiment 1). A proposal, not evidence. */
export const CRITERIA = { minVisits: 300, lead: 1.5 } as const;

export interface VariantCount { visits: number; signups: number; rate: number | null }
export interface WaitlistSummary {
  byVariant: Record<Variant, VariantCount>;
  /** The message with the most signups per visit, when any visit was counted. */
  best: Variant | null;
  /** Whether one message gets at least 1.5 times the signups per visit of each other one; insufficient until every message has 300 visits. */
  leader: "yes" | "no" | "insufficient";
}

/**
 * Visits and signups per message, counted only where the message was drawn at random: a link that names
 * the message (`?m=`) is a preview, and its signups are reported apart.
 */
export function summarize(visits: { variant: string; n: number }[], signups: { variant: string; n: number }[]): WaitlistSummary {
  const byVariant = Object.fromEntries(VARIANTS.map((v) => [v, { visits: 0, signups: 0, rate: null }])) as Record<Variant, VariantCount>;
  for (const r of visits) if (isVariant(r.variant)) byVariant[r.variant].visits += Number(r.n);
  for (const r of signups) if (isVariant(r.variant)) byVariant[r.variant].signups += Number(r.n);
  for (const v of VARIANTS) {
    const c = byVariant[v];
    c.rate = c.visits > 0 ? c.signups / c.visits : null;
  }
  const rated = VARIANTS.filter((v) => byVariant[v].rate !== null);
  const best = rated.length === 0 ? null : rated.reduce((a, b) => (byVariant[b].rate! > byVariant[a].rate! ? b : a));
  let leader: WaitlistSummary["leader"] = "insufficient";
  if (VARIANTS.every((v) => byVariant[v].visits >= CRITERIA.minVisits)) {
    const top = byVariant[best!].rate!;
    leader = top > 0 && VARIANTS.every((v) => v === best || top >= CRITERIA.lead * byVariant[v].rate!) ? "yes" : "no";
  }
  return { byVariant, best, leader };
}
