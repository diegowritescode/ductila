/*
 * What a visitor without an account can open (09, amendment of 2026-12-10): one of each kind, the rest with an account.
 * Lesson 1 and level 1 are where the landing page leads; Square 2017 is the real outage the waitlist and the first clip
 * lead to, with the lesson that tells it; one interview challenge, one AI proposal and one sandbox template. Plain data, so the pages,
 * the lists and the tests read the same choice.
 */

export const OPEN_LESSONS: readonly string[] = ["why-apis-fall", "what-happened-at-square"];
export const OPEN_EXERCISES: readonly string[] = ["saturation", "square-2017", "url-shortener", "failure-proof-checkout", "sandbox-monolith"];

export type Opening = { kind: "lesson"; id: string } | { kind: "exercise"; id: string };

/** What the page of something locked offers to try instead, in this order. Square's lesson opens from its exercise. */
export const SHOWCASE: readonly Opening[] = [
  { kind: "lesson", id: "why-apis-fall" },
  { kind: "exercise", id: "saturation" },
  { kind: "exercise", id: "square-2017" },
  { kind: "exercise", id: "url-shortener" },
  { kind: "exercise", id: "failure-proof-checkout" },
  { kind: "exercise", id: "sandbox-monolith" },
];

/** Whether a lesson or an exercise opens without an account. */
export const isOpen = (kind: Opening["kind"], id: string): boolean => (kind === "lesson" ? OPEN_LESSONS : OPEN_EXERCISES).includes(id);
