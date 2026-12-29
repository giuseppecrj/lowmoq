process.env.LOWMOQ_PGLITE = "memory";

import assert from "node:assert/strict";
import test from "node:test";
import { POST as sourcing } from "../src/app/api/sourcing/route";
import { closeLocalDb, sql } from "../src/lib/db";
import { parseSourcingRequest, SOURCING_MARKER } from "../src/lib/sourcing";

const body = {
  name: "Ada Buyer",
  email: "Ada@Example.com",
  part: "6061 enclosure, 80 mm wide, four M3 holes.",
  process: "CNC machining",
  quantity: "12",
  materialFinish: "6061-T6, clear anodize",
  locationCerts: "AS9100, Midwest",
  cadUrl: "https://example.com/enclosure.step",
};

test("sourcing request parser requires name, email, part, and quantity", () => {
  const missing = parseSourcingRequest({ email: "ada@example.com", part: "A bracket.", quantity: "4" });
  assert.equal(missing.ok, false);
  const badEmail = parseSourcingRequest({ ...body, email: "nope" });
  assert.equal(badEmail.ok, false);
  const badUrl = parseSourcingRequest({ ...body, cadUrl: "javascript:alert(1)" });
  assert.equal(badUrl.ok, false);
  const good = parseSourcingRequest(body);
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.value.email, "ada@example.com");
    assert.equal(good.value.quantity, "12");
    assert.equal(good.value.cadUrl, "https://example.com/enclosure.step");
  }
});

test("sourcing route refuses a cross-site post", async () => {
  const refused = await sourcing(
    new Request("https://lowmoq.org/api/sourcing", {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" },
      body: JSON.stringify(body),
    }),
  );
  assert.equal(refused.status, 403);
});

test("sourcing route saves a $149 request in rfq_leads", async () => {
  const short = await sourcing(
    new Request("https://lowmoq.org/api/sourcing", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://lowmoq.org" },
      body: JSON.stringify({ ...body, part: "no" }),
    }),
  );
  assert.equal(short.status, 400);

  const trapped = await sourcing(
    new Request("https://lowmoq.org/api/sourcing", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://lowmoq.org" },
      body: JSON.stringify({ ...body, company_fax: "http://spam.example" }),
    }),
  );
  assert.equal(trapped.status, 200);

  const saved = await sourcing(
    new Request("https://lowmoq.org/api/sourcing", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://lowmoq.org" },
      body: JSON.stringify(body),
    }),
  );
  assert.equal(saved.status, 200);
  const payload = (await saved.json()) as { ok?: boolean; id?: string };
  assert.equal(payload.ok, true);
  assert.ok(payload.id);

  const rows = await sql<{
    repeat_volume: string;
    buyer_email: string;
    quantity: string;
    notes: string;
    shop_slugs: string;
  }>("select repeat_volume, buyer_email, quantity, notes, shop_slugs from rfq_leads where id = $1", [payload.id]);
  assert.equal(rows[0]?.repeat_volume, SOURCING_MARKER);
  assert.equal(rows[0]?.buyer_email, "ada@example.com");
  assert.equal(rows[0]?.quantity, "12");
  assert.equal(rows[0]?.shop_slugs, "");
  assert.match(rows[0]?.notes ?? "", /LOWMOQ \$149 sourcing request/);
  assert.match(rows[0]?.notes ?? "", /Ada Buyer/);
  assert.match(rows[0]?.notes ?? "", /6061 enclosure/);

  const trappedRows = await sql<{ n: number | string }>(
    "select count(*) as n from rfq_leads where notes like $1",
    ["%spam.example%"],
  );
  assert.equal(Number(trappedRows[0]?.n ?? 0), 0);

  await closeLocalDb();
});
