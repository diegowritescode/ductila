/**
 * Which lessons this browser has seen to the end (08, section 4): the path marks them done. It lives in
 * localStorage, like the cases read, and never leaves the browser.
 */
const KEY = "ductila.lessons.v1";

export function lessonsSeen(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; }
}

export function markLessonSeen(id: string): void {
  const ids = lessonsSeen();
  if (ids.includes(id)) return;
  try { localStorage.setItem(KEY, JSON.stringify([...ids, id])); } catch { /* storage can be unavailable: the lesson then shows as not seen */ }
}
