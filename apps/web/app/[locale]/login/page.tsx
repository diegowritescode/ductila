import { notFound } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { isLocale, messages } from "@/lib/i18n";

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
