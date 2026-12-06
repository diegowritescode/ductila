/**
 * Which cases this browser has already read (07, section 3): an exercise opens with its case only the first
 * time. It lives in localStorage, like progress, and never leaves the browser.
 */
const KEY = "ductila.cases.v1";

function read(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; }
}

export function caseRead(id: string): boolean { return read().includes(id); }

export function markCaseRead(id: string): void {
  const ids = read();
  if (ids.includes(id)) return;
  try { localStorage.setItem(KEY, JSON.stringify([...ids, id])); } catch { /* storage can be unavailable: the case then opens again next time */ }
}
