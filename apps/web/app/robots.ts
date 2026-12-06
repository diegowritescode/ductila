import type { MetadataRoute } from "next";
import { indexingAllowed, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Before the launch everything is closed. After it, the content is open; accounts, the API, players and visitors' own replays are not content. */
export default function robots(): MetadataRoute.Robots {
  if (!indexingAllowed()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/embed/", "/*/login", "/*/register", "/*/replay", "/*/r/", "/*/study/", "/*/waitlist"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
