"use client";
/*
 * Consent for analytics (ADR-016). Nothing is sent, and no id exists, until the visitor says yes.
 * The choice and the random id live in this browser's localStorage: no cookie is set for analytics.
 */
import { useCallback, useEffect, useState } from "react";
import { TELEMETRY_VERSION, isAnonId, type EventName, type EventProps } from "./telemetry";

const CONSENT_KEY = "ductila.consent.v1";
const ANON_KEY = "ductila.anon.v1";
const CHANGED = "ductila:consent";

export type Consent = "granted" | "denied" | null;

/** A browser that sends the Global Privacy Control signal has already answered: no. */
export function privacySignal(): boolean {
  return typeof navigator !== "undefined" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function readConsent(): Consent {
  if (privacySignal()) return "denied";
  try {
    const v = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? "null") as { analytics?: unknown } | null;
    return v && typeof v.analytics === "boolean" ? (v.analytics ? "granted" : "denied") : null;
  } catch { return null; }
}

function anonId(): string | null {
  try { const id = localStorage.getItem(ANON_KEY); return isAnonId(id) ? id : null; } catch { return null; }
}

/** Records the visitor's answer. Yes creates the random id; no removes it. */
export function writeConsent(granted: boolean): void {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: granted, at: new Date().toISOString().slice(0, 10) }));
    if (granted) { if (!anonId()) localStorage.setItem(ANON_KEY, crypto.randomUUID()); }
    else localStorage.removeItem(ANON_KEY);
  } catch { /* storage unavailable: nothing is remembered, and nothing is sent */ }
  window.dispatchEvent(new Event(CHANGED));
}

/** Withdraws consent and asks the server to delete the events stored under this browser's id. */
export async function forgetMe(): Promise<boolean> {
  const id = anonId();
  writeConsent(false);
  if (!id) return true;
  try { return (await fetch("/api/events", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ anonId: id }) })).ok; } catch { return false; }
}

/** Sends one event, only with consent. Never throws and never delays the page. */
export function track<N extends EventName>(name: N, props: EventProps[N], locale: string): void {
  if (readConsent() !== "granted") return;
  const id = anonId();
  if (!id) return;
  void fetch("/api/events", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ version: TELEMETRY_VERSION, name, anonId: id, locale, props }) }).catch(() => {});
}

/** The visitor's answer, kept in step between the banner and the privacy page. `ready` is false until the browser was asked. */
export function useConsent() {
  const [state, setState] = useState<{ consent: Consent; ready: boolean; signal: boolean }>({ consent: null, ready: false, signal: false });
  useEffect(() => {
    const read = () => setState({ consent: readConsent(), ready: true, signal: privacySignal() });
    read();
    window.addEventListener(CHANGED, read);
    window.addEventListener("storage", read);
    return () => { window.removeEventListener(CHANGED, read); window.removeEventListener("storage", read); };
  }, []);
  const choose = useCallback((granted: boolean) => writeConsent(granted), []);
  return { ...state, choose };
}
