import type { MetadataRoute } from "next";
import { absoluteUrl, publicPaths } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-23T00:00:00.000Z");
  return publicPaths().map((path) => ({
    url: absoluteUrl(path),
    lastModified,
  }));
}
