import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LOCALES, type Locale } from "@/lib/i18n";

/** The first language the browser asks for that the site has. Spanish when it asks for neither. */
function preferred(accept: string | null): Locale {
  const wanted = (accept ?? "").split(",").map((part) => {
    const [tag = "", q] = part.trim().split(";q=");
    return { lang: tag.slice(0, 2).toLowerCase(), q: q === undefined ? 1 : Number(q) || 0 };
  }).sort((a, b) => b.q - a.q);
  for (const w of wanted) if ((LOCALES as readonly string[]).includes(w.lang)) return w.lang as Locale;
  return "es";
}

export default async function Root() {
  redirect(`/${preferred((await headers()).get("accept-language"))}`);
}
