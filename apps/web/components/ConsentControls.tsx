"use client";
import { useState } from "react";
import { useBackend } from "@/lib/backend";
import { forgetMe, useConsent } from "@/lib/consent";
import { messages, type Locale } from "@/lib/i18n";

/** On the privacy page: the visitor's current answer, and the way to change it or have their events deleted. */
export default function ConsentControls({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const { telemetry } = useBackend();
  const { consent, ready, signal, choose } = useConsent();
  const [deleted, setDeleted] = useState<boolean | null>(null);
  if (!telemetry) return <p className="muted">{t.consentOff}</p>;
  if (!ready) return null;
  return (
    <div className="consent-controls">
      <p id="consent-state"><strong>{signal ? t.consentSignal : consent === "granted" ? t.consentIsYes : consent === "denied" ? t.consentIsNo : t.consentIsUnset}</strong></p>
      {!signal && (
        <div className="row">
          {consent !== "granted" && <button type="button" onClick={() => { setDeleted(null); choose(true); }}>{t.consentYes}</button>}
          {consent !== "denied" && <button type="button" onClick={() => { setDeleted(null); choose(false); }}>{t.consentNo}</button>}
          {consent === "granted" && <button type="button" className="danger" onClick={() => { void forgetMe().then(setDeleted); }}>{t.consentForget}</button>}
        </div>
      )}
      {deleted !== null && <p className={deleted ? "notice" : "bad"} role="status">{deleted ? t.consentForgotten : t.consentForgetFailed}</p>}
    </div>
  );
}
