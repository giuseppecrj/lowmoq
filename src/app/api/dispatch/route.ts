import { randomUUID } from "node:crypto";
import { countInLastHour, sql } from "@/lib/db";
import { clientHash, json, readBody } from "@/lib/guard";
import { honeypotFilled, parseDispatchEmail } from "@/lib/validate";

export const runtime = "nodejs";

function duplicate(error: unknown): boolean {
  if (typeof error === "object" && error && "code" in error && (error as { code?: string }).code === "23505") return true;
  const message = error instanceof Error ? error.message : String(error);
  return /unique|duplicate/i.test(message);
}

export async function POST(req: Request) {
  const body = await readBody(req);
  if (!body.ok) return body.response;
  if (honeypotFilled(body.value)) return json({ ok: true });

  const parsed = parseDispatchEmail(body.value);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  const ip = clientHash(req);
  if ((await countInLastHour("dispatch_subscribers", ip)) >= 8) {
    return json({ error: "Too many signups. Try again later." }, 429);
  }

  try {
    await sql("insert into dispatch_subscribers (id, email, ip_hash) values ($1, $2, $3)", [
      randomUUID(),
      parsed.email,
      ip,
    ]);
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
  return json({ ok: true });
}
