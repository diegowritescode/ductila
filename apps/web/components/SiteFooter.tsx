import Link from "next/link";
import Logo from "@/components/Logo";
import type { Locale } from "@/lib/i18n";
import { lab } from "@/lib/lab";
import { pages } from "@/lib/pages";
import { site } from "@/lib/site-text";

export default function SiteFooter({ locale }: { locale: Locale }) {
  const t = site[locale];
  const p = pages[locale].footer;
  return (
    <footer className="site-foot">
      <div className="site-foot-in">
        <div className="foot-brand">
          <Logo height={22} />
          <p>{t.footer.tagline}</p>
        </div>
        <div className="foot-col">
          <h2>{t.footer.product}</h2>
          <Link href={`/${locale}`}>{t.nav.path}</Link>
          <Link href={`/${locale}/exercises`}>{t.nav.levels}</Link>
          <Link href={`/${locale}/learn`}>{t.footer.lessons}</Link>
          <Link href={`/${locale}/lab`}>{lab[locale].footer}</Link>
        </div>
        <div className="foot-col">
          <h2>{t.footer.about}</h2>
          <Link href={`/${locale}/model`}>{p.model}</Link>
          <Link href={`/${locale}/privacy`}>{p.privacy}</Link>
        </div>
      </div>
      <p className="foot-note">{p.note}</p>
    </footer>
  );
}
