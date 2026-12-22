import { rssXml } from "@/lib/feeds";

export function GET() {
  return new Response(rssXml(), {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
