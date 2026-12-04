import parts from "@/lib/logo-parts.json";

/**
 * The logo: the word in lowercase, with "the d that gives" as its first letter. The drawing comes from
 * brand/build-brand.mjs; the colours come from the page (`.logo` in globals.css), so it follows the theme.
 */
export default function Logo({ height = 26 }: { height?: number }) {
  return (
    <svg className="logo" viewBox={`0 0 ${parts.width} ${parts.height}`} width={(height * parts.width) / parts.height} height={height} role="img" aria-label="Ductila">
      <g transform={parts.transform} fill="none" strokeWidth={parts.stroke}>
        <circle className="stem" cx={parts.bowl.cx} cy={parts.bowl.cy} r={parts.bowl.r} />
        <path className="stem" d={parts.stem} />
        <path className="bend" d={parts.bend} strokeLinecap="round" />
      </g>
      <path className="word" d={parts.word} />
    </svg>
  );
}
