# ADR-028 · The home page is a path: a lesson, its level, then the real outage that uses it

- **Status:** Accepted (2026-12-07), to be merged only if Diego likes it once built
- **Decided by:** Diego said the site felt split: many features that do not connect, the education part
  the strongest and left disconnected, and a home page that sends people to solve at once. Claude proposed
  one path ([08](../08-ruta.md), Spanish). Diego approved it, and chose the first way out for E-12 (ask
  whether the person had used Ductila before), on 2026-12-07.
- **Related:** [08](../08-ruta.md), [07](../07-rumbo.md), [ADR-023](ADR-023-lessons-run-the-engine.md),
  [ADR-024](ADR-024-level-flow-and-stars.md), [ADR-025](ADR-025-the-e12-study-in-the-product.md)

## Context
The site grew in layers, each from a plan with another person in mind. 05 had someone experienced who
compares alternatives (compare, Lab, the model, sandbox). E-12 had someone starting (the lessons, the
city). 07 had a judge like LeetCode (the table of exercises, stars, attempts). Each piece works. None of
them owned the way through. The thirteen lessons were reachable only by their link, so that E-12 would
not be contaminated, and E-12 had no sessions yet. A lesson ended in its level, but no level led back to
its lesson. Someone who signed up landed on a table of 22 mixed rows.

## Decision
- **The path** (`lib/learning-path.ts`): ten units, one idea each. Each unit has its lesson, its level,
  and, when there is one, a real outage that uses the idea, with that outage's own lesson first. The
  three challenges close it, as the design round of an interview. Every lesson and every exercise
  that is not a sandbox template is on it exactly once. Square goes in unit 3 (retries), Slack and
  GitHub 2026 in unit 7 (autoscaling), Heroku in unit 8 (balancing). A test checks the order against
  where each lesson ends.
- **The home page of someone signed in is "Your path"** (`components/LearningPath.tsx`). The next step
  not done comes first, then every unit with its steps marked. A lesson is done once seen to the end in
  this browser (`lib/lessons-seen.ts`, localStorage). An exercise is done once solved, from the same
  progress as before (account or browser).
- **The table moves to `/[locale]/exercises`.** An old link to the home page with filters is sent there.
  So is the old board's `#incident`.
- **The navigation** has "Path" and "Exercises". Lab and the model move to the footer, which also links the
  lessons.
- **Links both ways:** a level names the lesson that leads to it. An incident names the lessons it uses:
  for GitHub 2026, units 7 and 3. The page a visitor sees without an account lists them too, so whoever
  arrives from a clip can learn first or play at once. On a passed level, "Next" opens the next step of
  the path. That step can be a lesson. A lesson's end leads back to the path.
- **The landing page's main button opens lesson 1,** which needs no account. Creating an account stays in
  its navigation and at its end.
- **E-12 goes on, with one more question** (ADR-025 amendment). The lessons are linked from now on.
- **Unchanged:** scenarios, engine and judge. The site is still not indexed. Playing a level still needs an
  account. The E-12 study's level shows no path, no case and no lesson links.

## Consequences
- The education part is the way in, and the judge is inside every step. F found that explanation alone
  does not sell and checked practice does: every lesson ends in a graded exercise.
- Lessons seen do not follow the account to another browser. The exercises do.
- GitHub 2026 had no lesson of its own at first; lesson 14 tells it since H66 (amendment below).
- E-12 loses nothing: it had no sessions, and a person who had used Ductila is now asked and left out.

## Amendment, 2026-12-07: GitHub 2026 has its lesson

Lesson 14, "What happened at GitHub in 2026?", is the incident's own lesson (point 5 of 08's work order;
[ADR-023](ADR-023-lessons-run-the-engine.md) amendment). In unit 7 it comes after Slack 2021 and before
GitHub 2026, as every outage's lesson does: the path has 31 steps, 14 lessons and 17 exercises. GitHub 2026
still names the lessons of units 7 and 3 before its own.

## Amendment, 2026-12-07: an eleventh unit, losing a zone

Point 5 of [10](../10-que-mas-construir.md)'s order (Spanish), idea 9: availability had no lesson and no
exercise. Unit 11, "Losing a zone", has lesson 15 ("What are two zones for?") and level 11 ("One zone goes
dark"), and no real outage yet. It comes after "All together" and before the challenges: every unit before it
is about load, and this one is about a failure of the infrastructure, which needs the balancer of unit 8 and the
capacity of unit 1. Levels keep their numbers, so level 11 comes last among the levels. The path has 12 units
with the challenges, 33 steps, 15 lessons and 18 exercises.

## Amendment, 2026-12-07: a twelfth unit, too many at once

Idea 10 in point 5 of [10](../10-que-mas-construir.md)'s order (Spanish): the engine simulates a database past
its best point (contention and coherency), and the design review names it (`connectionsPastPeak`), but no
exercise taught it. Unit 12, "Too many
at once", has lesson 16 ("Why do more connections serve less?") and level 12 ("More connections, fewer answers"),
and no real outage yet. Its topic is capacity, but it comes after "Losing a zone", as new units do: levels keep
their numbers, so level 12 comes last among the levels. The path has 13 units with the challenges, 35 steps, 16
lessons and 19 exercises.

## Amendment, 2026-12-07: a thirteenth unit, messages that always fail

Idea 10 in point 5 of [10](../10-que-mas-construir.md)'s order (Spanish): dead letters had no lesson and no
exercise. Unit 13, "Messages that always fail", has lesson 17 ("What do you do with a message that always
fails?") and level 13 ("The invoice that never goes through"), and no real outage yet. Its topic is queues; it comes
last among the units, as new ones do. The path has 14 units with the challenges, 37 steps, 17 lessons and 20
exercises.

## Amendment, 2026-12-07: a fourteenth unit, copies that only read

Point 5 of [10](../10-que-mas-construir.md)'s order (Spanish): the engine simulated read replicas and nothing
taught them. Unit 14, "Copies that only read", has lesson 18 ("What is a read replica for?") and level 14
("Everyone looking for a seat"), and no real outage yet. Its topic is scaling; it comes last among the units, as
new ones do. The path has 15 units with the challenges, 39 steps, 18 lessons and 21 exercises.

## Amendment, 2026-12-08: a fifteenth unit, what a page can do without

Point 7 of [10](../10-que-mas-construir.md)'s order (Spanish): engine 0.10.0 simulates an optional call, and
nothing taught graceful degradation. Unit 15, "What a page can do without", has lesson 19 ("What can a page do
without?") and level 15 ("The page that waits for suggestions"), and no real outage yet. Its topic is dependencies;
it comes last among the units, as new ones do. The path has 16 units with the challenges, 41 steps, 19 lessons and
22 exercises.

## Amendment, 2026-12-08: a sixteenth unit, a retry that charges twice

Point 7 of [10](../10-que-mas-construir.md)'s order (Spanish): engine 0.10.0 counts a side effect done twice, and
nothing taught idempotency. Unit 16, "A retry that charges twice", has lesson 20 ("Why does a retry charge
twice?") and level 16 ("Charged twice"), and no real outage yet. Its topic is retries; it comes last among the units,
as new ones do. The path has 17 units with the challenges, 43 steps, 20 lessons and 23 exercises.

## Amendment, 2026-12-08: a seventeenth unit, a balancer that checks

Point 7 of [10](../10-que-mas-construir.md)'s order (Spanish): engine 0.10.0 gives a balancer health checks, and
nothing taught them. Unit 17, "A balancer that checks", has lesson 21 ("What does a balancer check?") and level 17
("The balancer that never looked"), and no real outage yet. Its topic is availability; it comes last among the
units, as new ones do. The path has 18 units with the challenges, 45 steps, 21 lessons and 24 exercises.

## Amendment, 2026-12-16: the AI proposals close the path

Idea 13 of [10](../10-que-mas-construir.md) (Spanish, H106) adds a kind of exercise whose starting design is one an AI
assistant could propose. The last stretch, "The design round", has the three challenges and then the proposals: draw a
design, then review one. They have no lesson of their own: the first uses the idea of unit 3, retries. The path has 18
units with the challenges, 46 steps, 21 lessons and 25 exercises.

## Amendment, 2026-12-18: a second AI proposal

H108 adds "Where is my order?" after "The failure-proof checkout": an assistant proposes read replicas for a load
that is 9 in 10 writes, and the fix is unit 4's idea, a queue, with a writer fast enough to empty it. It has no lesson
of its own either. The path has 47 steps, 21 lessons and 26 exercises.

## Amendment, 2026-12-18: GitHub 2018 in the last unit

H109 adds GitHub's outage of 21 October 2018 ("43 seconds") as a real outage of unit 17, after level 17: the failover
left the primary across the country from the application, and the replicas fell short at the peak. It uses zones
(unit 11), replicas (unit 14) and regions (unit 17), and names those three lessons. It has no lesson of its own yet, so
the path goes from level 17 straight to it. The path has 48 steps, 21 lessons and 27 exercises.
