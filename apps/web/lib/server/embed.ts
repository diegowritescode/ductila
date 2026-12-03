/*
 * Licences of the embeddable player (ADR-017). A public embed always shows the attribution.
 * A licence is a key and a list of domains; an embed on one of those domains, with that key,
 * is shown without the attribution (white label).
 *
 * Licences come from DUCTILA_EMBED_LICENCES, a JSON list: [{"key":"...","domains":["example.com","*.example.org"]}].
 * A key is not a secret: it is written in the client's page. What protects a licence is the
 * domain list, checked against the address of the page that embeds the player.
 */
export interface Licence { key: string; domains: string[] }

/** Reads the licence list. Anything malformed is dropped: a broken setting must never unlock white label. */
export function parseLicences(raw: string | undefined): Licence[] {
  if (!raw) return [];
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(data)) return [];
  const out: Licence[] = [];
  for (const item of data as unknown[]) {
    if (typeof item !== "object" || item === null) continue;
    const { key, domains } = item as { key?: unknown; domains?: unknown };
    if (typeof key !== "string" || key.length < 8 || !Array.isArray(domains)) continue;
    const clean = domains.filter((d): d is string => typeof d === "string" && /^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(d));
    if (clean.length) out.push({ key, domains: clean });
  }
  return out;
}

function hostOf(address: string | null | undefined): string | null {
  if (!address) return null;
  try { return new URL(address).hostname.toLowerCase(); } catch { return null; }
}

function matches(host: string, domain: string): boolean {
  return domain.startsWith("*.") ? host.endsWith(domain.slice(1)) && host.length > domain.length - 1 : host === domain;
}

/**
 * Whether this embed is licensed: the key exists and the embedding page is on one of its domains.
 * `embedder` is the Referer of the frame's request, which a browser sets and a page cannot forge.
 * Without a key, a known key or an embedding address, the answer is the public mode.
 */
export function isLicensed(licences: Licence[], key: string | null | undefined, embedder: string | null | undefined): boolean {
  if (!key) return false;
  const host = hostOf(embedder);
  if (!host) return false;
  const licence = licences.find((l) => l.key === key);
  return !!licence && licence.domains.some((d) => matches(host, d));
}

/** The answer for the current deployment. */
export function embedLicensed(key: string | null | undefined, embedder: string | null | undefined): boolean {
  return isLicensed(parseLicences(process.env.DUCTILA_EMBED_LICENCES), key, embedder);
}
