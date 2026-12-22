import { createHash, timingSafeEqual } from "node:crypto";

export const BODY_LIMIT = 32 * 1024;

export function allowsWrite(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site) return false;
  const origin = req.headers.get("origin");
  return Boolean(origin && origin !== "null");
}

function headerValue(req: Request, name: string): string {
  return req.headers.get(name)?.trim() ?? "";
}

export function clientAddress(req: Request): string {
  const cloudflare = headerValue(req, "cf-connecting-ip");
  if (cloudflare) return cloudflare;
  const real = headerValue(req, "x-real-ip");
  if (real) return real;
  const forwarded = headerValue(req, "x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
    const closest = parts[parts.length - 1];
    if (closest) return closest;
  }
  return "unknown";
}

export function clientHash(req: Request): string {
  return createHash("sha256").update(`shortrun-v1|${clientAddress(req)}`).digest("hex");
}

export function configuredDeskTokens(): string[] {
  const values = [process.env.LOWMOQ_DESK_TOKEN, process.env.SHORTRUN_DESK_TOKEN]
    .map((value) => value?.trim() ?? "")
    .filter((value) => value.length > 0);
  return [...new Set(values)];
}

export function tokenMatches(provided: string, expected: string): boolean {
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

const failures = new Map<string, { count: number; resetAt: number }>();
const hits = new Map<string, { count: number; resetAt: number }>();

export function failureLimited(key: string, limit = 8, windowMs = 15 * 60 * 1000): boolean {
  const current = failures.get(key);
  if (!current || current.resetAt < Date.now()) return false;
  return current.count >= limit;
}

export function recordFailure(key: string, windowMs = 15 * 60 * 1000): void {
  const now = Date.now();
  const current = failures.get(key);
  if (!current || current.resetAt < now) {
    failures.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  current.count += 1;
}

export function hitLimited(key: string, limit = 8, windowMs = 60 * 60 * 1000): boolean {
  const now = Date.now();
  const current = hits.get(key);
  if (!current || current.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  current.count += 1;
  return current.count > limit;
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

function tooLarge(): Response {
  return json({ error: "Too large." }, 413);
}

function declaredLength(req: Request): number | null {
  const raw = req.headers.get("content-length");
  if (raw == null || raw.trim() === "") return null;
  if (!/^\d+$/.test(raw.trim())) return Number.NaN;
  return Number(raw.trim());
}

async function readLimited(req: Request, max: number): Promise<{ ok: true; text: string } | { ok: false; response: Response }> {
  const stream = req.body;
  if (!stream) return { ok: true, text: "" };
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > max) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, response: tooLarge() };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, response: tooLarge() };
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(bytes) };
}

export async function readBody(
  req: Request,
  max = BODY_LIMIT,
): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  if (!allowsWrite(req)) return { ok: false, response: json({ error: "Refused." }, 403) };
  const declared = declaredLength(req);
  if (declared != null && (Number.isNaN(declared) || declared > max)) {
    await req.body?.cancel().catch(() => undefined);
    return { ok: false, response: tooLarge() };
  }
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) {
    await req.body?.cancel().catch(() => undefined);
    return { ok: false, response: json({ error: "Send JSON." }, 415) };
  }
  const limited = await readLimited(req, max);
  if (!limited.ok) return limited;
  try {
    return { ok: true, value: JSON.parse(limited.text) as unknown };
  } catch {
    return { ok: false, response: json({ error: "Invalid JSON." }, 400) };
  }
}
