import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { isLocale, messages } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({ locale, path: "/login", title: messages[locale].signInTitle, description: messages[locale].signInWhy, index: false });
}

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  return (
    <main className="home">
      <header><h1>{t.signInTitle}</h1><p className="lede">{t.signInWhy}</p></header>
      <LoginForm locale={locale} />
    </main>
  );
}
