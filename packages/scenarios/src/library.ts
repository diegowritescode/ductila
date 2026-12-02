/* The scenario library. Scenarios are JSON data files; this module only lists them. */
import s01 from "../library/01-saturation.json" with { type: "json" };
import s02 from "../library/02-read-cache.json" with { type: "json" };
import s03 from "../library/03-retry-storm.json" with { type: "json" };
import s04 from "../library/04-async-queue.json" with { type: "json" };
import s05 from "../library/05-load-shedding.json" with { type: "json" };

/** Raw scenario documents, in track order. Load each with `loadScenario`. */
export const LIBRARY: unknown[] = [s01, s02, s03, s04, s05];
