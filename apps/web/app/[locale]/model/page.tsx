import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { pageMetadata } from "@/lib/site";
import { site } from "@/lib/site-text";
import Toc from "@/components/Toc";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const text = pages[locale].model;
  return pageMetadata({ locale, path: "/model", title: text.title, description: text.metaDescription });
}

/** The public statement of scope: what the engine represents well, what it simplifies and what it leaves out. */
export default async function ModelPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const text = pages[locale].model;
  const id = (i: number) => `part-${i + 1}`;
  // The wide frame (H98): the sections in the main column; beside them, a column that stays in view with every section
  // and what a result here is worth.
  return (
    <main className="wide prose reading reading-cols model-page">
      <header className="wide-head"><h1>{text.title}</h1><p className="lede">{text.lede}</p></header>
      <div className="wide-grid">
        <div className="wide-main">
          {text.sections.map((s, i) => (
            <section key={s.title} id={id(i)}>
              <h2>{s.title}</h2>
              {s.intro && <p>{s.intro}</p>}
              <ul>{s.items.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          ))}
        </div>
        <aside className="wide-side">
          <Toc title={site[locale].frame.toc} items={text.sections.map((s, i) => ({ id: id(i), label: s.title }))} />
          <p className="closing">{text.closing}</p>
          <Link href={`/${locale}`} className="back">← {text.back}</Link>
        </aside>
      </div>
    </main>
  );
}
