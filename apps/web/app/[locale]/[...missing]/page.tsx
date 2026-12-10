import { notFound } from "next/navigation";

/** Any address under a language that matches no page: the language's own page for it (`../not-found.tsx`). */
export default function Missing(): never {
  notFound();
}
