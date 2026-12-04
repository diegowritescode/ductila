import { ImageResponse } from "next/og";
import parts from "@/lib/logo-parts.json";

/* The pictures a link shows when it is shared. Same colours as the interface. Server only. */
export const PREVIEW_SIZE = { width: 1200, height: 630 };

const TONE = { ok: "#5FD3A6", bad: "#F97066" };

/** The logo as it goes on petrol: the word in the light ink, the bend in light copper. */
export function previewLogo(height: number) {
  return (
    <svg viewBox={`0 0 ${parts.width} ${parts.height}`} width={(height * parts.width) / parts.height} height={height}>
      <g transform={parts.transform} fill="none" strokeWidth={parts.stroke}>
        <circle cx={parts.bowl.cx} cy={parts.bowl.cy} r={parts.bowl.r} stroke="#F6F8F6" />
        <path d={parts.stem} stroke="#F6F8F6" />
        <path d={parts.bend} stroke="#E39A63" strokeLinecap="round" />
      </g>
      <path d={parts.word} fill="#F6F8F6" />
    </svg>
  );
}

/**
 * The picture of one page: what it is (`eyebrow`), its name (`title`), one line about it, and, for a run,
 * whether it held (`mark`).
 */
export function previewImage({ eyebrow, title, line, mark }: { eyebrow: string; title: string; line: string; mark?: { text: string; tone: keyof typeof TONE } }) {
  // A long title gets smaller letters, so it stays within three lines.
  const titleSize = title.length > 44 ? 60 : 76;
  // Two lines of text fit. A longer text is cut at the end of a sentence if there is one, otherwise at a word.
  let short = line;
  if (line.length > 150) {
    const sentence = line.lastIndexOf(". ", 150);
    short = sentence > 40 ? line.slice(0, sentence + 1) : `${line.slice(0, line.lastIndexOf(" ", 147))}…`;
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#0F3B46", color: "#F6F8F6" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {previewLogo(64)}
          {mark ? <div style={{ display: "flex", fontSize: 34, fontWeight: 600, padding: "10px 26px", borderRadius: 999, border: `3px solid ${TONE[mark.tone]}`, color: TONE[mark.tone] }}>{mark.text}</div> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", fontSize: 30, color: "#E39A63", letterSpacing: 2, textTransform: "uppercase" }}>{eyebrow}</div>
          <div style={{ display: "flex", fontSize: titleSize, fontWeight: 600, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 30, lineHeight: 1.3, color: "#B9CCCB", maxWidth: 1000 }}>{short}</div>
          <div style={{ display: "flex", width: 160, height: 8, background: "#E39A63" }} />
        </div>
      </div>
    ),
    PREVIEW_SIZE,
  );
}
