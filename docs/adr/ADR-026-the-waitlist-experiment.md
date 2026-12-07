# ADR-026 · The waitlist tests four messages, counts visits without identifying anyone, and keeps an address only with an authorization

- **Status:** Accepted (2026-12-06)
- **Decided by:** Diego set the direction and the order of work in [07](../07-rumbo.md) (section 4, step 3)
  and asked to start the step ("Arranca"). The four messages and the signal come from the research
  ([F, "Seis experimentos baratos"](../research/F-mercado-y-diferenciacion.md#seis-experimentos-baratos-deciden-si-vale-la-pena-seguir)).
  Claude designed the page, the counting and the wording.
- **Related:** [07](../07-rumbo.md), [E-13](../experiments/E-13-lista-de-espera.md),
  [ADR-016](ADR-016-telemetria-y-privacidad.md), [ADR-025](ADR-025-the-e12-study-in-the-product.md)

## Context
07 makes Ductila "the architecture judge in Spanish" and lists four ways to say it: an architecture
judge, learning from real outages, the simplest design that holds, and preparing the system design
round. Nobody knows yet which one makes people want it. The first demand experiment answers that with a
page that shows one message per visit and asks for an email. The signal was fixed before measuring:
one message gets at least 1.5 times the signups per visit of each other one, with 300 visits or more per
message. The product's usage analytics (ADR-016) need consent and a random id per browser; a waitlist
needs neither to count visits, and it does need the person's authorization to keep an address
(Colombia's Ley 1581 of 2012).

## Decision
- **One page, `/[locale]/waitlist`, reached only by the links Diego shares**: no link in the site, not in
  the sitemap, `noindex`, closed in `robots.txt`. The analytics banner is not shown there: the page asks
  its own question. The site's navigation stays, because the levels are free to try.
- **The server draws the message** ([`page.tsx`](../../apps/web/app/[locale]/waitlist/page.tsx)), one of
  four with equal chance, so the first HTML already shows it. Nothing is kept in the browser: a reload can
  draw another one. `?m=judge|incidents|simplest|interview` shows one on purpose: a preview, not counted
  as a visit, and its signups are reported apart. `?ref=name` (letters, digits, hyphens, 32 at most)
  says where the link was shared, for the community experiments that come later.
- **A visit is a count** (`waitlist_visit`: message, language, ref, time). The browser sends it once the
  page runs, so link previews and crawlers that run no script are not counted. No identifier, no cookie,
  no IP address, no browser description: the count is not personal data, so it needs no consent.
- **A signup needs a ticked authorization** that says what for (to hear when the exercise library opens
  and be offered early access), that the person is 18 or older, and that it can be deleted at any time,
  with a link to the privacy page. `waitlist_signup` keeps the address (lowercased, once), the language,
  the message, the ref, whether the message was drawn or named, the version of the authorization
  (`CONSENT_VERSION`) and the date: proof of what was accepted. An address already on the list gets the
  same answer as a new one.
- **Limits for the whole page**, since nothing identifies a visitor: 600 visits and 60 signups in ten
  minutes, then 429. A hidden field filled by a program makes the server answer as if it worked and keep
  nothing.
- **Retention:** an address is deleted when its owner asks (`pnpm waitlist delete EMAIL`) or 24 months
  after joining; the API removes older ones now and then.
- **Reading the results:** `pnpm waitlist` runs [`scripts/waitlist.mjs`](../../apps/web/scripts/waitlist.mjs)
  on the server: visits, signups and rate per message, in total and per language; the previews; the
  refs; and what the criterion says (`summarize` in [`lib/waitlist.ts`](../../apps/web/lib/waitlist.ts),
  tested). `pnpm waitlist csv` gives the list to write to.

## Consequences
- The messages are measured on equal traffic only where the visitor did not choose the message; a link
  shared with `?m=` cannot bias the count.
- A reload can show a second message, and each page load counts. With few visits that adds noise; at 300
  per message it is small.
- Nothing sends email yet. Writing to the list is done by hand from the CSV, and only for the purpose the
  authorization names.
- The privacy page names Ductila and the contact address (`PRIVACY_CONTACT`). Whether it should also
  name the person responsible for the data is Diego's decision.
- What is shared, where, and whether anything is ever charged stays Diego's decision (07, section 5).

## Amendment, 2026-12-07: the list promises the paid plan, and the privacy page names who is responsible

- **Decided by:** Diego, taking the recommendation ("si, vamos con todo eso").
- **The promise.** The library opened with #84, so "we will write when the exercise library opens" was out
  of date. The page and the authorization now say the list is for the paid plan: to hear when it opens, its
  founder's price for whoever joined, and early access to what is new. That is what experiment 2 (presale)
  needs. `CONSENT_VERSION` is `waitlist-2026-12-07`; the list had no addresses when it changed. Each address
  is written to only for what its version says.
- **Who is responsible.** Ley 1581 and its decree ask the privacy policy to name who is responsible for the
  data: name, domicile, address, email and phone. The page now shows them in a section "Quién es responsable
  de tus datos", from `PRIVACY_OWNER`, `PRIVACY_CITY`, `PRIVACY_ADDRESS`, `PRIVACY_PHONE` and
  `PRIVACY_CONTACT`. The values are written by hand into `deploy/.env` on the server, not into the public
  repository; a field left empty is not shown, and with no name the section is not shown. Diego is the
  responsible, as a natural person. The page also says how a query (10 business days, 5 more) and a claim
  (15 business days, 8 more) are answered, that the Superintendencia de Industria y Comercio comes after
  that, and the date the policy applies from.
