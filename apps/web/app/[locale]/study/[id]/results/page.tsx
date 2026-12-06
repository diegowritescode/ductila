import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StudyPanel from "@/components/StudyPanel";
import { isLocale, messages } from "@/lib/i18n";
import { canReadStudy, studyRows } from "@/lib/server/study";
import { pageMetadata } from "@/lib/site";
import { STUDY_ID, summarize } from "@/lib/study";

export const dynamic = "force-dynamic";

// To anyone else the page does not exist: no title, a 404.
export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || id !== STUDY_ID || !(await canReadStudy())) return {};
  const t = messages[locale].studyPanel;
  return pageMetadata({ locale, path: `/study/${id}/results`, title: t.title, description: t.lede, index: false });
}

/** The E-12 study's answers (ADR-025), for the accounts the owner granted with `pnpm study grant`. */
export default async function StudyResultsPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || id !== STUDY_ID || !(await canReadStudy())) notFound();
  const rows = await studyRows();
  const done = rows.filter((r) => r.finished_at).map((r) => new Date(r.finished_at!).getTime());
  const last = done.length ? `${new Date(Math.max(...done)).toISOString().slice(0, 16).replace("T", " ")} UTC` : null;
  return <StudyPanel locale={locale} summary={summarize(rows)} sessions={rows.length} finished={done.length} lastFinished={last} />;
}
