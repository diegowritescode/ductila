"use client";
import Link from "next/link";
import { messages, type Locale } from "@/lib/i18n";
import { useProgress } from "@/lib/progress";
import { useSession } from "@/lib/session";

interface Item { id: string; order: number; title: string; brief: string }

export default function LevelList({ items, locale, title, note }: { items: Item[]; locale: Locale; title: string; note?: string }) {
  const t = messages[locale];
  const { email } = useSession();
  const { progress } = useProgress(email !== null);
  const done = items.filter((s) => progress[s.id]?.everPassed).length;
  return (
    <>
      <h2>{title} <span className="count">{t.solvedCount(done, items.length)}</span></h2>
      {note && <p className="muted">{note}</p>}
      <ol className="levels">
        {items.map((s) => {
          const p = progress[s.id];
          return (
            <li key={s.id}>
              <Link href={`/${locale}/play/${s.id}`} className={p?.everPassed ? "done" : ""}>
                <span className="num">{String(s.order).padStart(2, "0")}</span>
                <span className="body"><strong>{s.title}</strong><span>{s.brief}</span></span>
                <span className="go">{p?.everPassed ? `✓ ${t.solved}` : p ? `${t.resume} →` : `${t.play} →`}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
