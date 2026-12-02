import { LIBRARY, loadScenario, type Scenario } from "@strukt/scenarios";

/** Scenarios that load cleanly, in track order. */
export function allScenarios(): Scenario[] {
  const out: Scenario[] = [];
  for (const doc of LIBRARY) {
    const r = loadScenario(doc);
    if (r.ok) out.push(r.scenario);
  }
  return out.sort((a, b) => a.order - b.order);
}
