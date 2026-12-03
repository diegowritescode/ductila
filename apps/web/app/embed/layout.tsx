import { Outfit } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"], weight: ["300", "400", "600"], display: "swap" });

/** The embeddable player has its own document: no navigation, no account, nothing but the run (ADR-017). */
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return <html className={outfit.className}><body className="embed-body">{children}</body></html>;
}
