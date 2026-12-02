import Link from "next/link";
import { notFound } from "next/navigation";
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
      <h2>{t.levels}</h2>
      <ol className="levels">
        {allScenarios().map((s) => (
          <li key={s.id}>
            <Link href={`/${locale}/play/${s.id}`}>
              <span className="num">{String(s.order).padStart(2, "0")}</span>
              <span className="body"><strong>{s.text[locale].title}</strong><span>{s.text[locale].brief}</span></span>
              <span className="go">{t.play} →</span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
