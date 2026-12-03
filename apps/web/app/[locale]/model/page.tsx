import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { pages } from "@/lib/pages";
import { pageMetadata } from "@/lib/site";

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
  return (
    <main className="home prose">
      <header><h1>{text.title}</h1><p className="lede">{text.lede}</p></header>
      {text.sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          {s.intro && <p>{s.intro}</p>}
          <ul>{s.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      ))}
      <p className="closing">{text.closing}</p>
      <Link href={`/${locale}`} className="back">← {text.back}</Link>
    </main>
  );
}
