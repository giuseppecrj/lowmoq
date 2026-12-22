import { randomUUID } from "node:crypto";
import { shops } from "@/data/shops";
import { sql } from "@/lib/db";
import { clientHash, hitLimited, readBody } from "@/lib/guard";
import { sameShopHost, withUtm } from "@/lib/outbound";
import { isShopMailto } from "@/lib/rfq-email";

export const runtime = "nodejs";

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F]/g, "").trim().slice(0, max);
}

export async function POST(req: Request) {
  const body = await readBody(req);
  if (!body.ok) return new Response(null, { status: 204 });
  const record = body.value && typeof body.value === "object" ? (body.value as Record<string, unknown>) : {};
  const shopSlug = clean(record.shopSlug, 80);
  const shop = shops.find((item) => item.id === shopSlug);
  const targetUrl = clean(record.targetUrl, 500);
  const sourcePath = clean(record.sourcePath, 200);
  const processFilter = clean(record.processFilter, 80);
  const source = clean(record.source, 40);
  const rfq = source === "rfq_mailto";
  if (!shop) return new Response(null, { status: 204 });
  if (rfq) {
    if (!shop.rfqEmail || !isShopMailto(targetUrl, shop.rfqEmail)) return new Response(null, { status: 204 });
  } else if (!sameShopHost(targetUrl, shop.websiteUrl)) {
    return new Response(null, { status: 204 });
  }
  if (hitLimited(`click:${clientHash(req)}`, 120)) return new Response(null, { status: 204 });

  try {
    await sql(
      `insert into outbound_clicks (id, shop_slug, source_path, process_filter, target_url)
       values ($1, $2, $3, $4, $5)`,
      [
        randomUUID(),
        shop.id,
        sourcePath.startsWith("/") ? sourcePath : "/",
        processFilter || (rfq ? "rfq_mailto" : null),
        rfq ? targetUrl : withUtm(targetUrl, "directory"),
      ],
    );
  } catch {
    // Local or unmigrated databases must not block the outbound click.
  }
  return new Response(null, { status: 204 });
}
