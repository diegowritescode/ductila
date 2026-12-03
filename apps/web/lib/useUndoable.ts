"use client";
import { useCallback, useReducer } from "react";

interface State<T> { past: T[]; present: T; future: T[]; at: number; key: string | null }
type Action<T> = { type: "set"; next: T | ((prev: T) => T); now: number; key: string | null } | { type: "replace"; value: T } | { type: "undo" } | { type: "redo" };

const LIMIT = 100;
/** Changes to the same thing closer together than this are one step: typing "250" in a field is one edit, not three. */
const MERGE_MS = 600;

function reduce<T>(s: State<T>, a: Action<T>): State<T> {
  switch (a.type) {
    case "set": {
      const next = typeof a.next === "function" ? (a.next as (prev: T) => T)(s.present) : a.next;
      if (next === s.present) return s;
      const merge = s.past.length > 0 && a.key !== null && a.key === s.key && a.now - s.at < MERGE_MS;
      return { past: merge ? s.past : [...s.past, s.present].slice(-LIMIT), present: next, future: [], at: a.now, key: a.key };
    }
    case "replace": return { past: [], present: a.value, future: [], at: 0, key: null };
    case "undo": return s.past.length === 0 ? s : { past: s.past.slice(0, -1), present: s.past[s.past.length - 1]!, future: [s.present, ...s.future], at: 0, key: null };
    case "redo": return s.future.length === 0 ? s : { past: [...s.past, s.present], present: s.future[0]!, future: s.future.slice(1), at: 0, key: null };
  }
}

/** A value with undo and redo. `replace` starts over with no history: for loading something, not for editing it. */
export function useUndoable<T>(initial: () => T) {
  const [state, dispatch] = useReducer(reduce<T>, undefined, () => ({ past: [], present: initial(), future: [], at: 0, key: null }));
  /** `key` names what is being edited: quick edits with the same key become one step. Without a key every change is its own step. */
  const set = useCallback((next: T | ((prev: T) => T), key: string | null = null) => dispatch({ type: "set", next, now: Date.now(), key }), []);
  const replace = useCallback((value: T) => dispatch({ type: "replace", value }), []);
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);
  return { value: state.present, set, replace, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}
