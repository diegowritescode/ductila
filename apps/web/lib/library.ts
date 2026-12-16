import { LIBRARY, loadScenario, type Scenario } from "@strukt/scenarios";
import type { Model } from "@strukt/model";

/** Scenarios that load cleanly, in track order. */
export function allScenarios(): Scenario[] {
  const out: Scenario[] = [];
  for (const doc of LIBRARY) {
    const r = loadScenario(doc);
    if (r.ok) out.push(r.scenario);
  }
  // Levels first, then incidents, then interview challenges, then AI proposals, then sandbox templates; each in its own order.
  const TRACKS = ["level", "incident", "challenge", "proposal", "sandbox"];
  const rank = (s: Scenario) => (TRACKS.indexOf(s.kind) + 1 || TRACKS.length + 1) * 1000 + s.order;
  return out.sort((a, b) => rank(a) - rank(b));
}

/** A scenario and its starting model, by id. */
export function findScenario(id: string): { scenario: Scenario; model: Model } | null {
  for (const doc of LIBRARY) {
    const r = loadScenario(doc);
    if (r.ok && r.scenario.id === id) return { scenario: r.scenario, model: r.model };
  }
  return null;
}
