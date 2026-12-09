# ADR-023 · Lessons run the real engine and quote its numbers

- **Status:** Accepted (2026-12-04)
- **Decided by:** Diego approved the plan ("si, vamos con ese plan please"): first the lesson player
  and lesson 1 in 2D, then the city version, then the test. Claude designed it.
- **Related:** [E-12](../experiments/E-12-ciudad-y-lecciones.md), [ADR-009](ADR-009-worker-sin-memoria-compartida.md),
  [ADR-014](ADR-014-vistas-isometrica-y-2d.md), [ADR-015](ADR-015-supuestos-visibles.md)

## Context
E-12 decided that lessons are for people who are starting, and that lesson 1 ("Why does an API go
down?") is built in the product in two versions: one only in the 2D diagram, one in the city that
ends in the 2D diagram. People then try one version each, and a level solved in 2D decides. The
script must be right before the style is compared, so the 2D version comes first.

The lesson rules from E-12, section 8: short steps; an introduction to each new piece that can be
skipped; a prediction before each reveal; labels and numbers on the objects; nothing on screen that
does not stand for a variable; the end in the 2D diagram.

## Decision
- **A lesson is data** in [`apps/web/lib/lessons.ts`](../../apps/web/lib/lessons.ts): one or more
  designs in the model format, a seed and a length, and steps. A step is one of four kinds:
  - `slide`: text over a still scene. With `primer`, it introduces a piece and can be skipped.
  - `watch`: plays a stretch of a run.
  - `predict`: a question with choices, exactly one right, each with its reason. The lesson waits
    for an answer, then shows the reason for the choice made and, if it was wrong, the right one.
  - `end`: what to take away, and a link to the level that practises it.
- **The engine runs the scenes in the browser**, in the same worker as the levels (a `runModel`
  message in [`sim.worker.ts`](../../apps/web/lib/sim.worker.ts), started by
  [`useRuns`](../../apps/web/lib/useRuns.ts)). Nothing is recorded in advance.
- **The text quotes the runs.** Every number in it is a placeholder (`{capacity1}`) that
  `lessonFigures` fills from the runs, written the way the locale writes numbers.
  [`test/lessons.test.ts`](../../apps/web/test/lessons.test.ts) runs the same scenes and pins the
  figures, and checks the claims the words make ("more than twice the ceiling", "three instances
  hold the spike"). This is ADR-015 applied to lessons: no number without its source.
- **The scene is the editor's canvas, read-only** (`Canvas` with `readOnly`). The components a step
  is about stand out and the rest are dimmed. Each box shows the average of the last second, not of
  the last tenth, because the text quotes averages. A stretch plays at twice real time and can be
  watched again; with reduced motion it shows its end. On a narrow screen the calls flow down, so the
  boxes stay readable. A box now shows its number of instances (`×3`) everywhere, not only in
  lessons: the fix of lesson 1 has to be visible on the object.
- **The route is `/[locale]/learn/[id]`**, open without an account because it saves nothing. While
  E-12 runs it is reachable only by its link: no link to it in the site, not in the sitemap, and
  `noindex`.
- **Two versions, one script** (added with the city version). `?v=city` opens the city version;
  without it, the 2D one. Both ask the same predictions in the same order. A step can belong to one
  version only (`only`), and can say different words in the city (`city`), where the maquette needs
  them ("each window is a request it serves at once"). The city version draws the scene as the
  maquette Diego chose in E-12 ([`components/lesson-city`](../../apps/web/components/lesson-city/),
  ported from [`experiments/e12-city`](../../experiments/e12-city/)), from the same runs and with the
  same average of the last second. Its flow runs left to right, as in the diagram. One step flattens
  it: the camera turns to look from above, the buildings lie down, and the diagram fades in over it
  in the same arrangement (top to bottom on a narrow screen, as the diagram there). Every step after
  that one is on the diagram, the question that transfers included, so both versions are assessed on
  the same picture. A browser without WebGL gets the whole lesson in 2D.

## Consequences
- A change to the engine that moves a figure fails a test before a learner reads a false number.
- Nothing is measured yet. The test of E-12 needs a version assigned to each person and the
  predictions recorded, with consent; that comes with its own change and updates
  [ADR-016](ADR-016-telemetria-y-privacidad.md).
- The city version keeps the steps and the script; only the scene and a few words change. A test
  checks that both versions ask the same questions and that nothing after the flattening is in the
  city.
- Each figure that walks stands for 40 requests per second and each figure in the queue for 2
  (`CITY` in `lessons.ts`). The text says so, and quotes those numbers from the same constant the
  scene uses.
- The lesson text lives in TypeScript, not in scenario files. That is enough for one lesson; with
  more lessons, a file format like the scenarios' may be worth it.

## Amendment, 2026-12-05: lesson 2, in 2D only

Lesson 2, "What does a cache do?" (`/es/learn/what-a-cache-does`), prepares level 2 (`read-cache`):
a database that serves fewer reads than arrive, a cache in front of it that answers the repeated ones,
and the errors while the cache is still empty. Claude wrote the script, with the same rules as lesson 1.

- **Each lesson brings its own figures.** `lessonFigures` looks up the lesson's function by its id
  (`apiFigures` for lesson 1, `cacheFigures` for lesson 2). The function is not a field of `Lesson`,
  because the lesson goes from the server page to the player as plain data. A test that runs on every lesson
  checks that each text is in both languages with every placeholder filled, that each prediction has
  one right answer, and that the lesson ends in a real level. Each lesson's own test pins its figures.
- **2D only, until the test decides.** E-12 says the other lessons take the form the test picks
  (section 9). A lesson has its city version only if it says so (`city: true`, today lesson 1 only);
  `?v=city` on any other lesson shows the 2D one, and a test checks that its steps have nothing of
  the city's. If the city wins, lesson 2 gets its maquette (the database as an archive on foundations,
  the cache as a stall by the door, as E-12 section 8 has them) and its `city` words.
- The text is still in TypeScript. Two lessons fit; at three or four, a file format is worth weighing again.

## Amendment, 2026-12-05: lessons 3 and 4, in 2D only

Two more lessons with the same rules, each prepared for its level and ending there. Claude wrote them.

- **Lesson 3, "Why doesn't the outage end with the spike?"** (`why-outages-stay`, level 3 `retry-storm`).
  An API retries each failed call to the database at once, up to three times. A ten-second spike fills
  the database's queue and the retries bring it about four times the clients' traffic. After the spike
  it still gets about 1,100 calls per second for a ceiling of 400, and nothing is served: each call
  waits in the full queue longer than the API waits for it. This is the collapse that E-12 says stays
  down (section 7). A retry budget of 10 % lets the database drain and recover 7 seconds after the spike.
- **Lesson 4, "What is a queue for?"** (`what-a-queue-is-for`, level 4 `async-queue`). A shop confirms
  each purchase only after its email is sent, and fails with the mailer in a sale. A message queue
  takes the emails and the shop answers in 2 ms. The cost is shown and computed: the backlog of about
  2,000 emails empties at what goes out minus what keeps coming in, about 40 seconds.
- "Requests" are "pedidos" in the Spanish of lessons 1 to 3. Lesson 4 says "compras" for the shop's
  purchases, so that the word does not mean two things in one lesson.

## Amendment, 2026-12-05: lessons 5 and 6, in 2D only

Two more lessons with the same rules, each prepared for its level and ending there. Claude wrote them.

- **Lesson 5, "Why does saying no help?"** (`why-saying-no-helps`, level 5 `load-shedding`). A flood of
  1,500 requests per second for 20 seconds reaches a database that serves about 400, behind a queue of
  3,000 places. Each request waits about 7.5 s in the full queue while the API waits 800 ms, so 0 % is
  served while the database works at 100 %, and it takes 15 seconds after the flood to empty the queue.
  A limit of 350 per second at the gateway turns about 1,150 per second away in a millisecond: 24 % is
  served during the flood, and everything comes back as soon as it ends.
- **Lesson 6, "Why does a slow dependency take everything down?"** (`why-slow-hurts`, level 6
  `slow-dependency`). One request in five calls an outside payment provider. The provider becomes 100
  times slower for 30 seconds, and the API waits for it up to 2 s: the payments would need 80 of the
  API's 60 slots, so 22 % is served, of the requests that never pay as well, while the database works
  at 3 %. A 300 ms timeout and a circuit breaker (open for 2 s after 5 failures in a row) serve 81 %,
  every request that does not pay.
- Lesson 6 is the first with a fault: `run.faults` takes the engine's faults, and the worker, the player
  and the tests pass them to every design of the lesson, so both designs face the same slow provider.

- The second amendment said to weigh a file format again at three or four lessons. Six now live in
  `lib/lessons.ts`, about 1,500 lines, and they stay in TypeScript: the type checker catches a missing
  language or field, and only Claude writes lessons so far. Split the file by lesson before it holds
  more, or move to a format when someone else writes them.

## Amendment, 2026-12-05: lessons 7 and 8, in 2D only

Two more lessons with the same rules, each prepared for its level and ending there. Claude wrote them.

- **Lesson 7, "Why does autoscaling arrive late?"** (`why-scaling-lags`, level 7 `scale-out`). A launch
  takes an API with two instances (about 400 requests per second) from 100 to 500 per second. Its
  queue is short: full, it takes 0.75 s, less than the client waits, so 80 % is served for as long as
  the launch lasts, not 0 % as in lesson 5. An autoscaler (2 to 6 instances, 70 %, 5 s to start)
  notices the load at second 11 and its instances arrive at second 16: until then 84 % is served,
  about as without it, then 100 %, and it settles at 4 instances. The window is the lesson.
- **Lesson 8, "What does a load balancer decide?"** (`what-a-balancer-decides`, level 8
  `uneven-backends`). Two servers that each manage about 1,000 per second share 300; at second 10
  server B becomes ten times slower (a fault, as in lesson 6). Taking turns keeps sending it 150 per
  second for a capacity of 100, and 50 % is served while A works at 16 %. Sending each request to
  the server with the fewest in progress gives B about 30 per second and serves 100 %.
- An autoscaled box now shows how many instances are up at that moment (`×6`), from the run; before a
  run it shows none, as before. Lesson 7 needs the count on the object, as lesson 1 needed `×3`.
- The player no longer assumes a lesson has an `api` node: only the city draws it, and lesson 8 has
  servers instead.

- `lib/lessons.ts` now holds eight lessons, about 1,900 lines, past the point the previous amendment
  set for splitting it. The split, one file per lesson with no change in behavior, comes in its own
  pull request before lesson 9, so that this one stays readable as content.

## Amendment, 2026-12-05: one file per lesson

`apps/web/lib/lessons.ts` became the folder [`apps/web/lib/lessons/`](../../apps/web/lib/lessons/), with
no change in behavior: one file per lesson (`01-why-apis-fall.ts` to `08-what-a-balancer-decides.ts`)
with its designs, its script and its figures function; `model.ts` with the types and what the
figures share (`S`, `CITY`, `avg`, `servedShare`); `index.ts` with the list in order, the figures by
lesson id, `fill` and what the player needs. Imports from `@/lib/lessons` are unchanged. Relative
imports inside the folder name their `.ts` file, because `lib/study.ts` and therefore the folder are
also loaded by plain Node (`scripts/study.mjs`). A new lesson is a new file and one line in
`index.ts`.

## Amendment, 2026-12-05: lessons 9 and 10, in 2D only

The last two lessons for the ten levels, with the same rules. Claude wrote them. Each is one file in
`lib/lessons/`, as the previous amendment set.

- **Lesson 9, "Why does a queue fill up?"** (`why-a-queue-fills`, level 9 `endless-backlog`). 150
  orders per second go to a queue and a worker finishes 100: the backlog grows by 50 every second and
  the queue of 2,000 is full at about second 40 (the sum) and 42 (the run). From then on about 50 orders
  per second are lost, 1,381 by second 70, while the client sees 100 % served. A second worker keeps
  the queue under 10; a queue twice as big only fills at second 80.
- **Lesson 10, "Why does an incident have more than one cause?"** (`why-incidents-compound`, level 10
  `sale-day`). The level's shop: a sale outruns the mailer that each order waits for (5 % served
  during the sale), the database slows down for three seconds in the middle, and retries at two
  layers keep it under about 1,600 calls per second after the sale (0 % served). A queue for the
  emails alone helps the sale (36 %) and not after it (0 %); with a retry budget too, the shop is back
  at second 31. It is the first lesson with three designs, one per fix, and the transfer question is
  the multiplication of retries across layers, (1 + 3) × (1 + 3) = 16.
- Every level now has its lesson, each ending in it.


## Amendment, 2026-12-05: three lessons for the incidents, in 2D only

One lesson for each of the three incident scenarios, with the same rules and format as the lessons
for the levels. Claude wrote them. Each tells a public incident in a simplified model, shows the
change that ended it and ends in the incident's scenario. Each is one file in `lib/lessons/`.

- **Lesson 11, "What happened at Square in 2017?"** (`what-happened-at-square`, incident 1
  `square-2017`). A session store that serves about 400 reads per second becomes four times slower
  from second 10 to 15. The login service retries each read at once, up to ten times. The store
  still gets about 2,000 reads per second when it is fast again, 11 times what the clients ask for,
  and 0 % of logins go through from second 30 on. With at most two retries, a wait and a budget of
  10 %, logins are back at second 17 and 100 % go through.
- **Lesson 12, "What happened at Heroku in 2013?"** (`what-happened-at-heroku`, incident 2
  `heroku-2013`). A router sends 36 requests per second at random to three dynos that serve one
  request at a time, about 61 % busy. Everything is served, and still one request in a hundred takes
  435 ms or more, nine times a request's 50 ms. A router that picks the dyno with the fewest in
  progress brings it to 212 ms; dynos that serve three at once, still at random, to 163 ms, which is
  what Heroku recommended. The scenario has six dynos; the lesson has three. In two columns, the
  router's arrows to the second column passed behind the first and seemed to join dynos to each
  other, and on a phone a single column of more than three becomes a row too small to read. The
  random scene ends at second 42, a moment when one dyno has a queue of four while another works
  30 % of the time; the text points at it and a test checks it.
- **Lesson 13, "What happened at Slack in 2021?"** (`what-happened-at-slack`, incident 3
  `slack-2021`). A web tier shrunk for the holidays to one server, with an autoscaler up to eight
  that need 15 seconds each to be ready, gets 400 requests per second at second 10. The autoscaler
  orders servers at second 11 and they are ready at second 26; until then 2 % is served. With the
  minimum raised to six before Monday, 99 % is served in the same seconds. A slide says what Slack's
  report lists in that direction, and that the real outage also had a saturated network.
- The end of an incident's lesson says "Ahora prueba el incidente N" ("Now try incident N"):
  `LessonPlayer` takes the kind of the scenario it practises (`practiceKind`), and the number is the
  scenario's order within its kind.
- Arrivals vary from one second to the next, and a box shows the last second. A scene whose text
  quotes a rate ends on a second whose box reads close to it: lesson 11's scenes end at second 30,
  where the store's box reads within 10 % of the 2,000 in the text, and a test checks it.
- The incident lessons are not linked from the site either, as the others, while E-12 runs.

## Amendment, 2026-12-05: an index of the lessons, not linked yet

`/[locale]/learn` lists the thirteen lessons in order, in two groups (for the levels, for the
incidents), each with its summary and the level or incident it ends in; lesson 1 also links to its
city version. It is the page the site will link to. Like the lessons, it is reachable only by its
link while E-12 runs: `noindex`, not in the sitemap, and nothing on the site points to it (an
end-to-end test checks the home page in both languages and the sitemap).

Diego asked why the lessons do not go on the home page now. The lessons teach what E-12 measures:
its three questions (capacity from concurrency and service time, a queue that receives more than it
serves, what helps a saturated service) are what lessons 1, 4, 5 and 9 teach, and its transfer task
is level 1, where lesson 1 ends. A participant who has seen them arrives knowing the answers, in
either version, and the study does not ask. Diego decided to wait for E-12 to end, and then to link
this page from the home page.

## Amendment, 2026-12-07: the lessons are linked, as steps of the path

The lessons and their index are linked from the site now ([ADR-028](ADR-028-the-learning-path.md),
[08](../08-ruta.md)). The path on the home page, the level that names its lesson, the page a visitor sees,
the footer and the landing page's main button all lead to them. Waiting for E-12 to end kept the
education part out of sight with no study running: it had no sessions. Diego chose instead to have the
study ask whether the person had used Ductila before, and to leave out whoever says yes (ADR-025
amendment). The pages stay `noindex` like the rest of the site while `ALLOW_INDEXING` is off.

## Amendment, 2026-12-07: lesson 14, GitHub 2026, in 2D only

The fourth incident has its lesson, with the same rules and format as lessons 11 to 13 (point 5 of
[08](../08-ruta.md)'s work order, Spanish). Claude wrote it.

- **Lesson 14, "What happened at GitHub in 2026?"** (`what-happened-at-github`, incident 4
  `github-2026`). Its starting design is the scenario's model, and its last design the scenario's
  solution; a test checks both. 300 requests per second go through a front door and a mesh sidecar
  to a token service. Each call holds its sidecar slot while the token service answers, about 200 ms,
  so the sidecar's 80 slots serve about 400 per second, and it does not grow; the token service grows
  from 2 to 3 servers. The peak, 650 per second at second 10, fills the sidecar at once, while the
  token service uses 80 of its 140 slots. Answers take longer than 1 s, and the clients retry at once,
  up to nine times: the front door gets about 6,400 calls per second, 10 times what people make, and
  0 % is served from second 25 to 60. Growing the sidecar to 3 servers lets through about 1,050 per
  second and still serves 0 %, since the queues hold calls whose client gave up; at most two retries
  with a wait and a budget of 10 % bring the calls down to about 710 per second and still serve 0 %,
  since the sidecar serves 400 of the 650. With both, requests are served again from second 20, and
  100 % from second 25 to 60. A slide says what GitHub did and what its analysis promises, and that the
  load balancers' exhausted network flows are left out. The last question carries the lesson to a
  proxy with 100 slots and calls of 50 ms, which fills from about 2,000 per second whatever the
  service's CPU says.
- It has four designs, one more than it shows: the one that only retries less is quoted in an answer
  and never played, so the text can say what it serves.
- The front door is named so in the lesson, as in the scenario since H65.

## Amendment, 2026-12-07: lesson 15, losing a zone, in 2D only

Lesson 15, "What are two zones for?", is the lesson of the availability unit (point 5 of
[10](../10-que-mas-construir.md)'s order, idea 9). It ends in level 11, "One zone goes dark".

- Two web servers in two zones behind the provider's load balancer serve 300 requests per second, each with
  room for about 200. Zone A goes dark at second 10. With the only database in zone A, 0 % is served: server B
  is running but has no database. With a database in each zone, server B alone fills and serves 66 %. With room
  for everything in each zone (8 at a time), 100 %. The last question carries it to three zones: each needs room
  for half the traffic.
- It is numbered 15 because the four outage lessons took 11 to 14. The index lists it with the levels' lessons.
- While a zone is dark, its boxes say "Down" (`downAt` in `lib/doc.ts`), here and on a level's or a replay's
  canvas: the samples alone showed a dark box as one at rest. A fault that starts at the second on screen does
  not show yet, so the prediction asked at second 10 does not give the answer away.

## Amendment, 2026-12-07: lesson 16, a database past its best point

Lesson 16, "Why do more connections serve less?", is the lesson of unit 12 (idea 10 in point 5 of
[10](../10-que-mas-construir.md)'s order). It ends in level 12, "More connections, fewer answers".

- An API with 2 instances of 50 in front of a database whose queries in progress get in each other's way
  (contention 0.03, coherency 0.004: its best point is 15 at once, about 830 per second). 400 requests per second
  arrive, and 850 from second 10 to 20. With 80 at once, the peak fills the database and it stays at 80 queries in
  progress, each about 230 ms instead of 11, serving about 350 per second, fewer than the 400 a normal second
  brings: from second 25 on, 89 % is served. With 16 at once, the peak waits in its queue, it serves about 830 per
  second through it, and 100 % is served. The last question carries it to a table of three points (20, 50 and 100 at
  once) and asks for the one that serves most.
- The best point is the one the design review finds (`connectionsPastPeak`), computed from the same formula, so the
  lesson and the review say the same number.
- Its peak is a little above the best point on purpose: at 700 per second the database never tipped, and the lesson
  had nothing to show.

## Amendment, 2026-12-07: lesson 17, a message that always fails

Lesson 17, "What do you do with a message that always fails?", is the lesson of unit 13 (idea 10 in point 5 of
[10](../10-que-mas-construir.md)'s order). It ends in level 13, "The invoice that never goes through".

- A queue of emails (60 a second), a worker that sends 15 at once through a provider that fails 1 call in 5, and 1
  email in 10 that goes to an address that does not exist. Handed out up to 50 times, each bad email keeps the worker
  busy 3 s: they alone would need 18 at once, the queue is full at second 21 and turns 430 away. Handed out once,
  about 690 are thrown away, about 450 of them good. Handed out up to 3 times, about 270 wait in the dead letters and
  none is turned away or lost. The last question carries Little's law to another queue: 2 bad messages a second, 50
  deliveries of 100 ms, 10 consumers.
- It has three designs and shows two: the one with a single delivery is quoted in an answer, as lesson 14 does.
- The number of bad emails is the share times the messages that arrived: the engine draws each one and does not
  count them apart, so the text says "about".

## Amendment, 2026-12-07: lesson 18, what a read replica is for

Lesson 18, "What is a read replica for?", is the lesson of unit 14 (point 5 in [10](../10-que-mas-construir.md)'s
order). It ends in level 14, "Everyone looking for a seat".

- An API in front of a database that serves 10 queries at once, 10 ms each (about 1,000 a second), where 9 queries
  in 10 only read. At 500 a second it serves everything; at 1,500 it serves about 1,000 and turns 490 away (67 %
  served). One read replica takes every read, 1,350 a second, and still turns 340 away (77 %), while the main copy
  has only the 150 writes. With two, each gets about 675 and everything is served. The last question is the limit:
  4,000 a second with 3 in 10 writes is 1,200 writes on a main copy that serves 1,000, and replicas take reads only.
- It has three designs and shows all three. The engine's samples count the replicas' slots with the main copy's,
  so the text quotes what is turned away, which only the replicas do, and not each copy's use.
- A replica in the engine is never behind; the takeaway says that a real one is.

## Amendment, 2026-12-08: the levels' isometric view in every lesson

Diego asked for it: most lessons had no isometric option. The city of lesson 1 and the isometric view of the levels
are two different drawings. The city (E-12) draws one API as a square with walking figures, and the test compares it
with the 2D diagram on lesson 1. The levels' view draws any design as buildings and bridges, from the same run.

- Every step that shows the diagram offers "2D" and "Isométrica", as a level does. It shows the step's design and run at
  the same tick, with the same playback. A step without numbers (`bare`) shows the maquette standing still. 2D is the
  default; the choice is kept in this browser (`ductila.lessonView.v1`), so the next lesson opens the same way.
- Not offered over the city of lesson 1, nor where the browser cannot draw it, nor in the E-12 study: its lesson
  compares the diagram with the city and nothing else, and a test checks that no step of it offers the view.
- The texts still speak of boxes and the diagram. A short legend, folded under the maquette, says how to read it
  (floors, windows, parcels, figures, cracks), with the same words as a level. *Changed the same day (H93):* see below.
- This does not decide E-12: the city stays on lesson 1 only, and "2D only, until the test decides" still holds for the
  city.

## Amendment, 2026-12-08: the maquette's own words

Diego asked for texts of their own over the isometric view. A look through the 21 lessons showed that their words
seldom name the drawing: they tell the run in numbers ("it works at 100 %, its queue is full"). What the maquette
needs is the other half: what to look at.

- **Under the maquette, what it shows.** Once a step's scene stands still, a line says what the maquette shows of the
  step's components: up to three, the step's focus in its order, else the ones in most trouble. Windows (dark, a few,
  about half, most, every one in red: the building is full), floors for an autoscaled service, cracks and a lean, a
  queue's racks, and a component whose zone is down. Pieces the run does not change (a square, a stall, a roundabout,
  a toll gate) are left out.
- **Read the way the drawing reads.** `lib/iso-read.ts` holds the thresholds, and both `IsoView` and the words use it:
  red windows from 97 % of the slots, cracks from half of the last 2 s saturated with a line, a lean past 70 % of the
  last 6 s. The words describe the tick the drawing shows, not a second's average, so they cannot say what is not on
  screen (a dyno with one slot is full or empty at an instant, as its one window is).
- **The same pattern as the figures.** Nothing is written by hand per step: the words come from the run, and a test
  runs every step of every lesson and checks that both languages say something sensible, with the thresholds pinned.
- **Own words where the diagram's name the diagram.** A step gets `iso: { title?, body? }` where its text speaks of
  boxes or bars, as `city` does for the city version. Today only lesson 1's client ("the number on the box").

## Amendment, 2026-12-08: the lesson as a stage, on the maquette by default

Diego found the maquette too small to appreciate. At 1900×980 it took about 700×380 px, the page kept to 1180 px
wide, and, the page being short, the site's footer took a third of the screen. Of three layouts he chose the stage:

- **The scene fills the screen below the bar.** The page is as tall as the window (with a floor of 560 px, below
  which it scrolls), up to 1760 px wide. The scene, with its view switch and clock above it and what the maquette
  shows, the legend and "watch again" under it, takes everything but the step's panel.
- **The step is a panel.** About a quarter of the width (340 to 440 px). Its text scrolls inside it if it is long,
  and its buttons stay at its foot, above a rule. The text is a little larger (16.5 px, line height 1.6).
- **The site's footer waits** until the lesson is left: a lesson page does not show it.
- **On a phone** the scene comes first, at 55 % of the screen's height, and the step follows below it.
- **The maquette by default** ([ADR-014](ADR-014-vistas-isometrica-y-2d.md) amendment): every step on the diagram
  opens on the isometric view unless the person chose 2D, once, for the whole site. *Changed the same day (H95):*
  Diego preferred 2D as the default once the stage was in; the maquette is a click away and the choice is kept.
- **Not in the E-12 study.** Its lesson keeps the page it began with and the 2D diagram, so the test still compares
  what it set out to compare.

