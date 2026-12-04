import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AuthPage from "@/components/AuthPage";
import { isLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";
import { site } from "@/lib/site-text";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({ locale, path: "/register", title: site[locale].auth.registerTitle, description: site[locale].auth.registerLede, index: false });
}

export default async function RegisterPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string | string[] }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { next } = await searchParams;
  return <AuthPage mode="register" locale={locale} next={typeof next === "string" ? next : undefined} />;
}
