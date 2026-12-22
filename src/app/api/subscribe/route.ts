import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { clientHash, hitLimited, json, readBody } from "@/lib/guard";
import { honeypotFilled, parseSubscribe } from "@/lib/validate";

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

  const parsed = parseSubscribe(body.value);
  if (!parsed.ok) return json({ error: parsed.error }, 400);

  if (hitLimited(`subscribe:${clientHash(req)}`)) return json({ error: "Too many signups. Try again later." }, 429);

  try {
    await sql(
      "insert into newsletter_subscribers (id, email, source_path) values ($1, $2, $3) on conflict (email) do nothing",
      [randomUUID(), parsed.email, parsed.sourcePath],
    );
  } catch (error) {
    if (!duplicate(error)) throw error;
  }
  return json({ ok: true });
}
