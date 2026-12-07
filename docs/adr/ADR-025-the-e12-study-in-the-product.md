# ADR-025 · The E-12 study runs in the product, anonymous, with its criteria fixed in code

- **Status:** Accepted (2026-12-05)
- **Decided by:** Diego asked to go on with the next large block after the level flow. E-12 (section 9)
  had already set the test: one version per person, a level solved in 2D, three comprehension
  questions and one of preference. Claude designed the instrumentation and proposed the numeric
  thresholds of the criteria; Diego approved all of it ("sí, aprobado todo") before the first session
  ([E-12, section 11](../experiments/E-12-ciudad-y-lecciones.md#11-protocolo-de-la-prueba)).
- **Related:** [E-12](../experiments/E-12-ciudad-y-lecciones.md), [ADR-008](ADR-008-replay-y-versionado.md),
  [ADR-016](ADR-016-telemetria-y-privacidad.md), [ADR-023](ADR-023-lessons-run-the-engine.md),
  [ADR-024](ADR-024-level-flow-and-stars.md)

## Context
Lesson 1 exists in two versions, 2D and a city that flattens into the diagram (ADR-023). E-12 decides
between them with 10 to 20 people that Diego recruits, half of them starting out. Diego can recruit
but needs the product built to test it. For that, a link has to give each person one version and
keep what happens: the predictions in the lesson, the comprehension questions, whether they solve a
new level in the diagram, and their preference. The people are not users with accounts, and the
measurement must not mix with the site's usage analytics.

## Decision
- **One page, `/[locale]/study/e12`, reachable only by the link Diego sends**: no link in the site,
  not in the sitemap, `noindex`, closed in `robots.txt`. No account. The site's analytics banner is
  not shown there: the study asks its own consent.
- **Consent, then four parts, in this order** ([`Study.tsx`](../../apps/web/components/Study.tsx)):
  1. *Consent and experience.* What is recorded and what is not, the retention, "how much have you
     programmed" (four answers), and two separate yeses: 18 or older, and agreeing to take part.
     Nothing is stored before both.
  2. *The lesson,* in the version the server assigns (`LessonPlayer` with a `study` prop). Each
     prediction is kept with the milliseconds it took. The end is one button that goes on, with the
     version actually shown: a browser without WebGL sees the city version in 2D, and the report
     leaves that session out.
  3. *Three questions* ([`lib/study.ts`](../../apps/web/lib/study.ts), `QUIZ`): capacity from
     concurrency and service time, what a queue does when more arrives than is served, and which change
     helps a saturated service. Other numbers than the lesson's, no answer shown, and an "I am not
     sure" that counts as wrong. They come right after the lesson and before the level, so the level's
     hints cannot teach the answers.
  4. *The level* `saturation` (level 1, which practises what the lesson teaches and is new to the
     person) in the editor, with the guide (ADR-024). It saves no progress, sends no analytics,
     ignores a design saved in the browser, and can be left unsolved ("I cannot solve it: go on").
  5. *The preference*: the same moment of the lesson in both versions, side by side, and "as a
     diagram", "as a city" or "I do not mind". Shown at the end, after everything measured.

  The end gives a six-character code (no 0, 1, I or O). Quoting it is how a person has their answers
  deleted. A reload goes on at the part where it was; the session lives in `localStorage`.
- **Assignment is balanced within the stratum**: the server gives the version with fewer sessions
  among people of the same stratum, and a tie at random (`chooseVersion`). The strata are E-12's:
  "starting" (never programmed, learning, under two years of work) and "experienced" (two years or
  more).
- **The server works out every number that matters** (`POST` and `PATCH /api/study`):
  right and wrong of each prediction and question from the lesson's and quiz's data, and whether the
  level was solved by running the last design itself (`checkSubmission`, as ADR-008 does for
  progress). The browser's word is taken only for counts it alone sees: runs, hints, seconds, and the
  stars, which are kept only when the server's run passes. A finished session cannot change.
- **Nothing identifies the person**: no account, email, name, IP address or browser description is
  read or stored. A secret token (18 random bytes) authorizes the session's updates. Free text is not
  asked, so nobody can type their name into the data. Sessions are deleted 12 months after they start
  (checked on about 1 in 20 new sessions), or earlier by code. At most 100 sessions start per hour.
- **The criteria are numbers in code, fixed before measuring** (`CRITERIA` in `lib/study.ts`), and
  [`scripts/study.mjs`](../../apps/web/scripts/study.mjs) prints what they say: `report` (per version
  and stratum), `csv` (one line per session) and `delete <CODE>`. It says "not enough yet" below five
  finished sessions per version. In production it runs in the `migrate` container
  ([deploy/README.md](../../deploy/README.md#the-e-12-study)).

## Consequences
- Diego can start recruiting with one link; the analysis is a command, not a spreadsheet built by hand.
- Ten to twenty people cannot show small differences. The report gives descriptive numbers and the
  verdict of the criteria as E-12 wrote them, not significance; E-12 accepts that.
- Level 1 is a near transfer: same idea, other numbers and words. A far transfer (a level about
  another idea) would measure something else, and is out of this test.
- `study_session` is a table without an organization, like `event`: its rows belong to nobody.
- While building it, the city version turned out to read the sample one tenth of a second ahead of
  the diagram. At the end of a stretch that showed the start of the next one (275 requests per second
  where the text and the diagram say 193). Fixed in `CityScene` before any session, since the study
  compares exactly those two pictures.

## Amendment, 2026-12-05: a private page with the answers

Diego asked for a central view of the study, to follow it while he recruits without a terminal. It
is `/[locale]/study/e12/results`: the numbers of `report` on a page, read-only. It shows progress among
people starting toward the five finished per version, the three criteria with their verdicts, and the
table per version and stratum. Deleting a session stays a command.

- **Who sees it.** Only accounts listed in a new table, `study_admin` (a user id, with a foreign key
  to `user` that deletes the permission with the account). Anyone else, signed in or not, gets a 404
  with no title: the page does not say it exists. It is `noindex`, and `robots.txt` already closes
  `/*/study/`.
- **Why a table and not a list of emails in `deploy/.env`.** Addresses are not checked by email yet
  (no email provider), so anyone could make an account with an address that is not registered.
  A list of emails would let them in. The permission is bound to an account id instead, when the
  owner grants it: `pnpm study grant <email>` (`scripts/study.mjs grant`) finds the one account that
  signs in with that address and prints its id, creation date and ways of signing in. Whoever signs
  in with that address and its password owns that account. `pnpm study revoke <email>` takes it
  back. A table also needs no restart, and the end-to-end test can grant an account.
- **Seeing the criteria during the study.** Diego chose the full panel over progress alone. The risk
  is stopping as soon as the result looks good. The criteria still say "not enough yet" below five
  finished per version, and the thresholds stay as approved.

## Amendment, 2026-12-05: the study's level offers only the 2D view

E-12's protocol (section 11) has each person solve level 1 on the 2D diagram, but the level is the
site's editor, and it kept its 2D / isometric switch. Nobody had taken the study yet. Diego decided on
2026-12-05 to restyle the isometric view as the maquette chosen in E-12 without waiting for the study.
With the switch, a person given the 2D version could then see the city during the transfer task. The
study's level now has no switch (`Play` with `study`), and the end-to-end test checks that the
isometric button is absent there.

## Amendment, 2026-12-07: the study asks whether the person had used Ductila before

The lessons are linked from the site now ([ADR-028](ADR-028-the-learning-path.md)), so a participant may
have seen lesson 1, or solved level 1, before the study. At the start, next to the experience, the study
asks "Had you used Ductila before today: its lessons or its exercises?" (`usedBefore`, required). The
answer is stored in `study_session.used_before`. Such a session runs whole, but it is left out of the
criteria, as one shown the other version for lack of WebGL is. It is also left out of the count that
balances the versions, since the criteria do not read it. The report, the CSV and the private page say how
many were left out for this reason. E-12 had no sessions when the question was added, so no data changes.
The thresholds do not change.
