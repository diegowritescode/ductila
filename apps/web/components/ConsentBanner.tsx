"use client";
import Link from "next/link";
import { useBackend } from "@/lib/backend";
import { useConsent } from "@/lib/consent";
import { messages, type Locale } from "@/lib/i18n";

/**
 * Asks once whether usage may be measured (ADR-016). Both answers weigh the same, nothing is sent
 * before a yes, and a browser that already says no through its privacy signal is not asked.
 */
export default function ConsentBanner({ locale }: { locale: Locale }) {
  const t = messages[locale];
  const { telemetry } = useBackend();
  const { consent, ready, choose } = useConsent();
  if (!telemetry || !ready || consent !== null) return null;
  return (
    <aside className="consent" aria-label={t.consentTitle}>
      <p><strong>{t.consentTitle}</strong> {t.consentText} <Link href={`/${locale}/privacy`}>{t.consentMore}</Link></p>
      <div className="row">
        <button type="button" id="consent-no" onClick={() => choose(false)}>{t.consentNo}</button>
        <button type="button" id="consent-yes" onClick={() => choose(true)}>{t.consentYes}</button>
      </div>
    </aside>
  );
}
