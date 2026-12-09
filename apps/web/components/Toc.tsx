"use client";
import { useEffect, useState } from "react";

export interface TocItem { id: string; label: string; note?: { text: string; ok: boolean } }

/**
 * "On this page", in the side column of a long page (H98): every section by name, with an optional short note (the
 * Lab's verdicts), and the section being read marked as the page scrolls.
 */
export default function Toc({ title, items }: { title: string; items: TocItem[] }) {
  const [at, setAt] = useState<string | null>(null);
  const ids = items.map((i) => i.id).join(" ");
  useEffect(() => {
    const sections = ids.split(" ").map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;
    // The last section whose top has gone past a line just under the bar.
    const onScroll = () => {
      let current = sections[0]!.id;
      for (const el of sections) if (el.getBoundingClientRect().top <= 120) current = el.id;
      setAt(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids]);
  return (
    <nav className="card toc" aria-label={title}>
      <h2>{title}</h2>
      <ol>
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={at === i.id ? "location" : undefined}>
              <span>{i.label}</span>
              {i.note && <span className={`toc-note ${i.note.ok ? "ok" : "bad"}`}>{i.note.text}</span>}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
