import { ImageResponse } from "next/og";

/* The picture a link to the site shows when it is shared. Same colours as the interface. */
export const alt = "Ductila";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#0F3B46", color: "#F6F8F6" }}>
        <div style={{ display: "flex", fontSize: 44, fontWeight: 600, letterSpacing: -1 }}>ductila</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 600, lineHeight: 1.05, letterSpacing: -2, maxWidth: 940 }}>Design systems that bend without breaking.</div>
          <div style={{ display: "flex", width: 160, height: 8, background: "#E39A63" }} />
        </div>
      </div>
    ),
    size,
  );
}
