/* The scenario library. Scenarios are JSON data files; this module only lists them. */
import s01 from "../library/01-saturation.json" with { type: "json" };
import s02 from "../library/02-read-cache.json" with { type: "json" };
import s03 from "../library/03-retry-storm.json" with { type: "json" };
import s04 from "../library/04-async-queue.json" with { type: "json" };
import s05 from "../library/05-load-shedding.json" with { type: "json" };
import s06 from "../library/06-slow-dependency.json" with { type: "json" };
import s07 from "../library/07-scale-out.json" with { type: "json" };
import s08 from "../library/08-uneven-backends.json" with { type: "json" };
import s09 from "../library/09-endless-backlog.json" with { type: "json" };
import s10 from "../library/10-sale-day.json" with { type: "json" };
import s11 from "../library/11-zone-loss.json" with { type: "json" };
import s12 from "../library/12-too-many-connections.json" with { type: "json" };
import s13 from "../library/13-poison-message.json" with { type: "json" };
import s14 from "../library/14-read-replicas.json" with { type: "json" };
import s15 from "../library/15-degradation.json" with { type: "json" };
import s16 from "../library/16-double-charge.json" with { type: "json" };
import s17 from "../library/17-region-loss.json" with { type: "json" };
import c01 from "../library/c01-url-shortener.json" with { type: "json" };
import c02 from "../library/c02-cold-cache.json" with { type: "json" };
import c03 from "../library/c03-ticket-sale.json" with { type: "json" };
import i01 from "../library/i01-square-2017.json" with { type: "json" };
import i02 from "../library/i02-heroku-2013.json" with { type: "json" };
import i03 from "../library/i03-slack-2021.json" with { type: "json" };
import i04 from "../library/i04-github-2026.json" with { type: "json" };
import i05 from "../library/i05-github-2018.json" with { type: "json" };
import p01 from "../library/p01-failure-proof-checkout.json" with { type: "json" };
import p02 from "../library/p02-where-is-my-order.json" with { type: "json" };
import b01 from "../library/s01-monolith.json" with { type: "json" };
import b02 from "../library/s02-three-tier.json" with { type: "json" };
import b03 from "../library/s03-queue-worker.json" with { type: "json" };
import b04 from "../library/s04-microservices.json" with { type: "json" };
import b05 from "../library/s05-two-zones.json" with { type: "json" };

/** Raw scenario documents: the levels in track order, then the incidents, then the interview challenges, then the AI proposals, then the sandbox templates. Load each with `loadScenario`. */
export const LIBRARY: unknown[] = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16, s17, i01, i02, i03, i04, i05, c01, c02, c03, p01, p02, b01, b02, b03, b04, b05];
