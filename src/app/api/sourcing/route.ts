import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { clientHash, hitLimited, json, readBody } from "@/lib/guard";
import { parseSourcingRequest, SOURCING_MARKER, sourcingNotes } from "@/lib/sourcing";
import { honeypotFilled } from "@/lib/validate";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await readBody(req);
  if (!body.ok) return body.response;
  if (honeypotFilled(body.value)) return json({ ok: true });

  const parsed = parseSourcingRequest(body.value);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  if (hitLimited(`sourcing:${clientHash(req)}`, 8)) {
    return json({ error: "Too many requests. Try again later." }, 429);
  }

  const value = parsed.value;
  const id = randomUUID();
  try {
    await sql(
      `insert into rfq_leads
        (id, process, material, quantity, repeat_volume, tolerance_finish, cad_ready, target_date, buyer_email, shop_slugs, notes)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        value.process,
        value.materialFinish,
        value.quantity,
        SOURCING_MARKER,
        value.locationCerts,
        value.cadUrl ? "yes" : "no",
        null,
        value.email,
        "",
        sourcingNotes(value),
      ],
    );
  } catch {
    return json({ error: "Could not save the request. It is still on this page." }, 503);
  }
  return json({ ok: true, id });
}
