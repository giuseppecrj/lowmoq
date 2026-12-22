import { randomUUID } from "node:crypto";
import { countInLastHour, sql } from "@/lib/db";
import { clientHash, json, readBody } from "@/lib/guard";
import { honeypotFilled, parseIntake } from "@/lib/validate";
import { stateName } from "@/lib/catalog";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readBody(req);
  if (!body.ok) return body.response;
  if (honeypotFilled(body.value)) return json({ ok: true });

  const parsed = parseIntake(body.value);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  const ip = clientHash(req);
  if ((await countInLastHour("shop_submissions", ip)) >= 8) {
    return json({ error: "Too many filings. Try again later." }, 429);
  }

  const id = randomUUID();
  const value = parsed.value;
  await sql(
    `insert into shop_submissions
      (id, shop_name, website, city, region, state_code, processes, min_moq, lead_time, contact_email, note, ip_hash, status)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending')`,
    [
      id,
      value.shopName,
      value.website,
      value.city,
      value.state ? stateName(value.state) : null,
      value.state,
      value.processes.length ? value.processes.join(",") : null,
      value.minMoq,
      value.leadTime,
      value.contactEmail,
      value.note,
      ip,
    ],
  );
  return json({ ok: true, id });
}
