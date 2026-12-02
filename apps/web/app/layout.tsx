import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Ductila", description: "Design systems that bend without breaking." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
