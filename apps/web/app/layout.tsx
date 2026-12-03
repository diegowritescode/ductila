import type { Metadata } from "next";
import { SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

// Read per request: the public address comes from the deployment's settings.
export function generateMetadata(): Metadata {
  return { metadataBase: new URL(siteUrl()), title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` }, description: "Design systems that bend without breaking." };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
