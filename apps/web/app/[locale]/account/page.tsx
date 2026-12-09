import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AccountDelete from "@/components/AccountDelete";
import { isLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/site";
import { site } from "@/lib/site-text";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({ locale, path: "/account", title: site[locale].accountPage.title, description: site[locale].accountPage.lede, index: false });
}

/** The signed-in account: what it keeps, and the way to delete it (10, idea 24). */
export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = site[locale].accountPage;
  const { sessionEmail } = await import("@/lib/server/session");
  const email = await sessionEmail();
  const nav = site[locale].nav;
  // The wide frame (H98): what the account keeps and where to go in the main column; deleting it in the side column.
  return (
    <main className="wide prose account-page">
      <header className="wide-head">
        <h1>{t.title}</h1>
        {email !== null && <p className="who">{email}</p>}
      </header>
      {email === null ? (
        <p>{t.signedOut} <Link href={`/${locale}/login?next=/${locale}/account`}>{t.signInLink}</Link></p>
      ) : (
        <div className="wide-grid">
          <div className="wide-main">
            <p className="lede">{t.lede}</p>
            <section className="card account-go">
              <h2>{t.goTitle}</h2>
              <ul>
                <li><Link href={`/${locale}`}>{nav.path} →</Link></li>
                <li><Link href={`/${locale}/learn`}>{nav.lessons} →</Link></li>
                <li><Link href={`/${locale}/exercises`}>{nav.levels} →</Link></li>
              </ul>
            </section>
          </div>
          <aside className="wide-side">
            <AccountDelete locale={locale} email={email} />
          </aside>
        </div>
      )}
    </main>
  );
}
