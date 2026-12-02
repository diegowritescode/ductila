import { notFound } from "next/navigation";
import LevelList from "@/components/LevelList";
import { isLocale, messages } from "@/lib/i18n";
import { allScenarios } from "@/lib/library";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  return (
    <main className="home">
      <header>
        <h1>{t.tagline}</h1>
        <p className="lede">{t.intro}</p>
      </header>
      <LevelList locale={locale} items={allScenarios().map((s) => ({ id: s.id, order: s.order, title: s.text[locale].title, brief: s.text[locale].brief }))} />
    </main>
  );
}
