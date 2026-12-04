import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AuthPage from "@/components/AuthPage";
import { isLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";
import { site } from "@/lib/site-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({ locale, path: "/login", title: site[locale].auth.signInTitle, description: site[locale].auth.signInLede, index: false });
}

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string | string[] }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { next } = await searchParams;
  return <AuthPage mode="login" locale={locale} next={typeof next === "string" ? next : undefined} />;
}
