import { randomUUID } from "node:crypto";
import { shops } from "@/data/shops";
import { countInLastHour, sql } from "@/lib/db";
import { clientHash, json, readBody } from "@/lib/guard";
import { honeypotFilled, parseClaim } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readBody(req);
  if (!body.ok) return body.response;
  if (honeypotFilled(body.value)) return json({ ok: true });

  const shopId =
    body.value && typeof body.value === "object" && typeof (body.value as { shopId?: unknown }).shopId === "string"
      ? (body.value as { shopId: string }).shopId
      : "";
  const shop = shops.find((item) => item.id === shopId);
  const parsed = parseClaim(body.value, shop);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  const ip = clientHash(req);
  if ((await countInLastHour("shop_claims", ip)) >= 8) return json({ error: "Too many filings. Try again later." }, 429);

  const id = randomUUID();
  const value = parsed.value;
  await sql(
    `insert into shop_claims
      (id, shop_id, claimant_name, role, email, domain_note, spec_update, sweet_spot, ip_hash, status)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')`,
    [id, value.shopId, value.name, value.role, value.email, value.domainNote, value.specUpdate, value.sweetSpot, ip],
  );
  return json({ ok: true, id });
}
