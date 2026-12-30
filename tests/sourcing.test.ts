process.env.LOWMOQ_PGLITE = "memory";

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

test("shop pages offer a compact sourcing shortlist link in the body", async () => {
  const source = await readFile(new URL("../src/app/shop/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(source, /className="fine sourcing-line"/);
  assert.match(source, /Want a few alternatives to this shop\?/);
  assert.match(source, /href="\/sourcing"/);
  assert.match(source, /Get a shortlist for \$149/);
  assert.match(source, /Visit shop website/);
  assert.match(source, /Request quote/);
});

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
  const sparse = parseSourcingRequest({
    name: "Ada Buyer",
    email: "ada@example.com",
    part: "A small aluminum bracket.",
    quantity: "about 20",
  });
  assert.equal(sparse.ok, true);
  if (sparse.ok) {
    assert.equal(sparse.value.process, null);
    assert.equal(sparse.value.materialFinish, null);
    assert.equal(sparse.value.locationCerts, null);
    assert.equal(sparse.value.cadUrl, null);
    assert.equal(sparse.value.quantity, "about 20");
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
    process: string | null;
    material: string | null;
    repeat_volume: string;
    buyer_email: string;
    quantity: string;
    tolerance_finish: string | null;
    cad_ready: string | null;
    target_date: string | null;
    notes: string;
    shop_slugs: string;
  }>(
    "select process, material, repeat_volume, buyer_email, quantity, tolerance_finish, cad_ready, target_date, notes, shop_slugs from rfq_leads where id = $1",
    [payload.id],
  );
  assert.equal(rows[0]?.repeat_volume, SOURCING_MARKER);
  assert.equal(rows[0]?.buyer_email, "ada@example.com");
  assert.equal(rows[0]?.quantity, "12");
  assert.equal(rows[0]?.cad_ready, "https://example.com/enclosure.step");
  assert.equal(rows[0]?.tolerance_finish, null);
  assert.equal(rows[0]?.target_date, null);
  assert.equal(rows[0]?.shop_slugs, "");
  assert.match(rows[0]?.notes ?? "", /LOWMOQ \$149 sourcing request/);
  assert.match(rows[0]?.notes ?? "", /Ada Buyer/);
  assert.match(rows[0]?.notes ?? "", /6061 enclosure/);
  assert.match(rows[0]?.notes ?? "", /AS9100, Midwest/);

  const sparse = await sourcing(
    new Request("https://lowmoq.org/api/sourcing", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://lowmoq.org" },
      body: JSON.stringify({
        name: "Ada Buyer",
        email: "ada@example.com",
        part: "A small aluminum bracket.",
        quantity: "about 20",
      }),
    }),
  );
  assert.equal(sparse.status, 200);
  const sparsePayload = (await sparse.json()) as { id?: string };
  assert.ok(sparsePayload.id);
  const sparseRows = await sql<{
    process: string | null;
    material: string | null;
    quantity: string;
    tolerance_finish: string | null;
    cad_ready: string | null;
    target_date: string | null;
  }>("select process, material, quantity, tolerance_finish, cad_ready, target_date from rfq_leads where id = $1", [
    sparsePayload.id,
  ]);
  assert.equal(sparseRows[0]?.process, null);
  assert.equal(sparseRows[0]?.material, null);
  assert.equal(sparseRows[0]?.quantity, "about 20");
  assert.equal(sparseRows[0]?.tolerance_finish, null);
  assert.equal(sparseRows[0]?.cad_ready, null);
  assert.equal(sparseRows[0]?.target_date, null);

  const trappedRows = await sql<{ n: number | string }>(
    "select count(*) as n from rfq_leads where notes like $1",
    ["%spam.example%"],
  );
  assert.equal(Number(trappedRows[0]?.n ?? 0), 0);

  await closeLocalDb();
});
