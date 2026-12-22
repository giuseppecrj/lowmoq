import { sql } from "@/lib/db";
import { clientHash, configuredDeskTokens, failureLimited, json, readBody, recordFailure, tokenMatches } from "@/lib/guard";

export const runtime = "nodejs";

type SubmissionRow = {
  id: string;
  created_at: string;
  shop_name: string;
  website: string | null;
  city: string | null;
  region: string | null;
  state_code: string | null;
  processes: string | null;
  min_moq: number | null;
  lead_time: string | null;
  contact_email: string;
  note: string | null;
  status: string;
};

type ClaimRow = {
  id: string;
  created_at: string;
  shop_id: string;
  claimant_name: string;
  role: string;
  email: string;
  domain_note: string | null;
  spec_update: string | null;
  sweet_spot: string | null;
  status: string;
};

type SubscriberRow = {
  id: string;
  created_at: string;
  email: string;
  source_path: string | null;
};

type PartnerRow = {
  id: string;
  created_at: string;
  kind: string;
  name: string;
  company: string;
  email: string;
  website: string | null;
  notes: string | null;
};

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseReview(value: unknown): { kind: "submission" | "claim"; id: string; status: "approved" | "rejected" } | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const kind = record.kind === "submission" || record.kind === "claim" ? record.kind : null;
  const status = record.status === "approved" || record.status === "rejected" ? record.status : null;
  const id = typeof record.id === "string" && ID.test(record.id) ? record.id : null;
  if (!kind || !status || !id) return null;
  return { kind, id, status };
}

export async function POST(req: Request) {
  const body = await readBody(req);
  if (!body.ok) return body.response;

  const expected = configuredDeskTokens();
  if (!expected.length) return json({ error: "The ledger is not configured on this server." }, 404);

  const ip = clientHash(req);
  if (failureLimited(`desk:${ip}`)) return json({ error: "Too many attempts." }, 429);

  const provided =
    body.value && typeof body.value === "object" && typeof (body.value as { token?: unknown }).token === "string"
      ? (body.value as { token: string }).token
      : "";

  if (!expected.some((token) => tokenMatches(provided, token))) {
    recordFailure(`desk:${ip}`);
    return json({ error: "Token refused." }, 401);
  }

  const review =
    body.value && typeof body.value === "object" && "review" in body.value
      ? parseReview((body.value as { review?: unknown }).review)
      : null;
  if (body.value && typeof body.value === "object" && "review" in body.value && !review) {
    return json({ error: "Review is missing a kind, id, or status." }, 400);
  }
  if (review) {
    const table = review.kind === "claim" ? "shop_claims" : "shop_submissions";
    const updated = await sql<{ id: string }>(`update ${table} set status = $1 where id = $2 returning id`, [
      review.status,
      review.id,
    ]);
    if (!updated.length) return json({ error: "That row is not in the ledger." }, 404);
  }

  const submissions = await sql<SubmissionRow>(
    `select id, created_at, shop_name, website, city, region, state_code, processes, min_moq, lead_time, contact_email, note, status
     from shop_submissions
     order by case when status = 'pending' then 0 else 1 end, created_at desc
     limit 200`,
  );
  let claims: ClaimRow[] = [];
  try {
    claims = await sql<ClaimRow>(
      `select id, created_at, shop_id, claimant_name, role, email, domain_note, spec_update, sweet_spot, status
       from shop_claims
       order by case when status = 'pending' then 0 else 1 end, created_at desc
       limit 200`,
    );
  } catch {
    claims = await sql<ClaimRow>(
      `select id, created_at, shop_id, claimant_name, role, email, domain_note, spec_update, status
       from shop_claims
       order by case when status = 'pending' then 0 else 1 end, created_at desc
       limit 200`,
    );
  }
  const subscribers = await sql<SubscriberRow>(
    `select id, created_at, email, source_path
     from newsletter_subscribers
     order by created_at desc
     limit 200`,
  );
  const partners = await sql<PartnerRow>(
    `select id, created_at, kind, name, company, email, website, notes
     from partner_inquiries
     order by created_at desc
     limit 200`,
  );
  let clicks = 0;
  let rfqs = 0;
  let topClicks: { shop_slug: string; n: number }[] = [];
  try {
    const clickRows = await sql<{ n: number | string }>("select count(*) as n from outbound_clicks");
    const rfqRows = await sql<{ n: number | string }>("select count(*) as n from rfq_leads");
    const top = await sql<{ shop_slug: string; n: number | string }>(
      "select shop_slug, count(*) as n from outbound_clicks group by shop_slug order by n desc limit 8",
    );
    clicks = Number(clickRows[0]?.n ?? 0);
    rfqs = Number(rfqRows[0]?.n ?? 0);
    topClicks = top.map((row) => ({ shop_slug: row.shop_slug, n: Number(row.n) }));
  } catch {
    clicks = 0;
    rfqs = 0;
  }
  return json({ ok: true, submissions, claims, subscribers, partners, clicks, rfqs, topClicks });
}
