# ADR-027 · A shared exercise link names its place, and four steps are counted from it without identifying anyone

- **Status:** Accepted (2026-12-06)
- **Decided by:** Diego chose clips of real incidents next (07, section 5, experiment 3) and, asked where
  their links should lead, took the recommendation: to the exercise, with a place that can be counted
  ("vamos con esa propuesta recomendada"). Claude designed the counting and the wording.
- **Related:** [07](../07-rumbo.md), [F, "Seis experimentos baratos"](../research/F-mercado-y-diferenciacion.md#seis-experimentos-baratos-deciden-si-vale-la-pena-seguir),
  [ADR-026](ADR-026-the-waitlist-experiment.md), [ADR-016](ADR-016-telemetria-y-privacidad.md)

## Context
Experiment 3 shares short clips of the three real incidents in Spanish-speaking communities, with
tracked links. F measures it in waitlist signups: at least one post brings 100 or more. Pointing the
clips at the waitlist was weighed and set aside. Someone who has just watched Square fall would land on
a page that cannot open Square. They would see one of four messages at random, and only one of the four
is about incidents. The page also promises to tell people when a library opens that is already open. The
exercise is the better landing. Since #75 the case of every incident is public to a visitor without an
account, and the account is one step away. Without a way to tell which post brought whom, though, the
experiment measures nothing.

## Decision
- **A link to an exercise can name a place:** `/[locale]/play/<id>?ref=sysarmy`, with the same rule as
  the waitlist's ref: lowercase letters, digits and hyphens, 32 at most. It names a place, never a person.
  Any other value is ignored. The page's canonical address has no ref.
- **Four steps are counted** for that place and exercise, in `ref_step`. Each row keeps the place, the
  step, the exercise, the language and the time:
  - `visit`: the exercise's page opened from outside the site, on the gate or in the workspace. Coming back
    to it after signing in is not a second visit (the referrer is the site itself).
  - `account`: an account made with the form on the way in. The ref travels in `next`: `safeNext` now
    accepts `?ref=` and no other query.
  - `run`: the first design the player runs in that visit. The automatic run of the starting design does
    not count.
  - `solved`: the first pass in that visit.
- **Nothing identifies anyone.** The browser sends each step to `POST /api/refs` once the page runs, so
  link previews and crawlers that run no script are not counted. No identifier, no cookie, nothing kept
  in the browser, no IP address, no browser description, and no link to the account. The count is not
  personal data and needs no consent, as with the waitlist's visits (ADR-026). The privacy page says so in
  both languages.
- **A limit for every link at once:** 1,200 steps in ten minutes, then 429.
- **Reading the results:** `pnpm refs` runs [`scripts/refs.mjs`](../../apps/web/scripts/refs.mjs) on the
  server. It shows the four steps per place and per place and exercise, and whether the signal holds.
  The signal is F's threshold counted in accounts instead of waitlist signups: one place brings 100
  accounts or more. An account is a stronger sign than an address: the person came to try.

## Consequences
- Only accounts made with the email form count as `account`. An account made with GitHub from the gate
  goes through GitHub and back, and is not counted. Coming back from GitHub counts the visit a second time,
  and its runs and passes count too.
- A step is counted per page load. A reload that comes from outside counts the visit again. A pass after
  leaving and coming back by another way is not counted for the place.
- The study level (E-12) counts nothing: it never carries a ref.
- The waitlist stays for the presale (experiment 2). Its promise to tell people when the library opens
  is out of date since #84. Changing it is Diego's decision.

## Amendment, 2026-12-07: the steps without an account, each once per tab

Levels open without an account ([ADR-022](ADR-022-accounts-with-a-password.md) amendment;
[09](../09-jugar-sin-cuenta.md), Spanish). The four steps stay. For most visitors their order changes: `visit`,
`run` and `solved` come signed out, and `account` comes after the pass, from the card under the verdict, whose
links carry the ref in `next`. An account made from the menu instead carries no ref and is not counted for the
place.

Each step is counted once per browser tab, not once per page load. The tab remembers which steps it counted
(`sessionStorage`, `ductila.ref-steps`), so the run and the pass after creating the account are not counted
again, and a reload of the shared link is not a second visit. That memory holds no identifier, is never sent and
goes when the tab closes. It replaces "nothing kept in the browser" above, and the privacy page says so in both
languages.

The signal stays at 100 accounts from one place. It is harder to reach than before, since nobody needs an
account to try; an account made after a pass says more than one made to start.

## Amendment, 2026-12-10: a link to an exercise that opens with an account

Since the sample of [ADR-022](ADR-022-accounts-with-a-password.md) (amendment of 2026-12-10), most exercises open
with an account. A shared link to one of those shows the way in: the visit is counted there, once per tab, and its
links carry the ref in `next`, so the account made from it counts for the place. The run and the pass then come
signed in, as before 2026-12-07. Links to the open exercises (Square 2017, level 1) behave as in the amendment
above. The signal is unchanged.
