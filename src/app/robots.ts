import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/catalog";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/desk",
        "/api/submissions",
        "/api/claims",
        "/api/subscribe",
        "/api/partner",
        "/api/desk",
        "/api/dispatch",
        "/api/track",
        "/api/rfq",
        "/api/sourcing",
      ],
    },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
    host: SITE_ORIGIN,
  };
}
