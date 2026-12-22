import { randomUUID } from "node:crypto";
import { countInLastHour, sql } from "@/lib/db";
import { clientHash, json, readBody } from "@/lib/guard";
import { honeypotFilled, parsePartner } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readBody(req);
  if (!body.ok) return body.response;
  if (honeypotFilled(body.value)) return json({ ok: true });

  const parsed = parsePartner(body.value);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  const ip = clientHash(req);
  if ((await countInLastHour("partner_inquiries", ip)) >= 8) {
    return json({ error: "Too many inquiries. Try again later." }, 429);
  }

  const value = parsed.value;
  await sql(
    `insert into partner_inquiries (id, kind, name, company, email, website, notes, ip_hash)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [randomUUID(), value.kind, value.name, value.company, value.email, value.website, value.notes, ip],
  );
  return json({ ok: true });
}
