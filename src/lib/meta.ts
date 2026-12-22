import type { Metadata } from "next";
import { SITE_NAME, SITE_ORIGIN } from "./catalog";
import { absoluteUrl } from "./site";

const IMAGE = `${SITE_ORIGIN}/og.png`;

export function pageMeta({
  title,
  description,
  path,
  type = "website",
  noindex = false,
  rss = false,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  noindex?: boolean;
  rss?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    alternates: {
      canonical: url,
      ...(rss ? { types: { "application/rss+xml": `${SITE_ORIGIN}/rss.xml` } } : {}),
    },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type,
      images: [{ url: IMAGE, width: 1200, height: 630, alt: "LOWMOQ" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [IMAGE],
    },
  };
}
