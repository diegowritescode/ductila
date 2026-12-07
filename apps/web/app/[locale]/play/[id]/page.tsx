import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LevelGate from "@/components/LevelGate";
import Play from "@/components/Play";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";
import { isRef } from "@/lib/refs";
import { backendEnabled } from "@/lib/server/env";
import { pageMetadata } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const scenario = allScenarios().find((s) => s.id === id);
  if (!scenario) return {};
  const t = messages[locale];
  const text = scenario.text[locale];
  const kind = t.trackLabel(scenario.kind);
  return pageMetadata({ locale, path: `/play/${id}`, title: `${text.title} (${kind} ${scenario.order})`, description: `${text.brief} ${text.goal}`.slice(0, 300), ownImage: true });
}

export default async function PlayPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ ref?: string | string[] }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const scenario = allScenarios().find((s) => s.id === id);
  if (!scenario) notFound();
  // Where the link was shared, when it says so (ADR-027).
  const { ref } = await searchParams;
  const from = isRef(ref) ? ref : null;
  // With accounts on, a level is played by someone signed in. A visitor still reads what the level is about.
  if (backendEnabled && (await (await import("@/lib/server/session")).sessionEmail()) === null) return <LevelGate scenario={scenario} locale={locale} from={from} />;
  // The next thing to solve in the board's order: the next level, and after the last one the first incident, and so on.
  const all = allScenarios().filter((s) => s.kind !== "sandbox");
  const after = scenario.kind === "sandbox" ? undefined : all[all.findIndex((s) => s.id === scenario.id) + 1];
  const t = messages[locale];
  const next = after ? { href: `/${locale}/play/${after.id}`, label: `${t.trackLabel(after.kind)} ${after.order}`, title: after.text[locale].title } : null;
  return <Play scenario={scenario} locale={locale} next={next} from={from} />;
}
