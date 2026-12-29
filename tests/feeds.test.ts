import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GET as llms } from "../src/app/llms.txt/route";
import { GET as rss } from "../src/app/rss.xml/route";
import { llmsText, rssXml } from "../src/lib/feeds";
import { parsePartner } from "../src/lib/validate";

test("llms.txt names the canonical directory and blog", async () => {
  const response = llms();
  assert.equal(response.status, 200);
  const text = await response.text();
  assert.equal(text, llmsText());
  assert.match(text, /https:\/\/lowmoq\.org/);
  assert.match(text, /\/blog\/starship-stainless/);
  assert.match(text, /\/blog\/instant-quote-tolerance-trap/);
  assert.match(text, /\/blog\/upfront-payment-small-batch-leverage/);
  assert.match(text, /\/blog\/fifteen-person-machine-shops/);
  assert.match(text, /\/blog\/published-minimums-74-shops/);
  assert.match(text, /\/blog\/lot-charge-step-only-rfq/);
  assert.match(text, /\/blog\/anodizing-masking-small-batch-cnc/);
  assert.match(text, /\/blog\/clean-drc-not-fab-ready-pcb/);
  assert.match(text, /\/blog\/ai-cad-quote-desk/);
  assert.equal(text.includes("/notes"), false);
  assert.match(text, /agent-friendly US small-batch/);
  assert.match(text, /\/api\/shops/);
  assert.match(text, /\/api\/mcp/);
  assert.match(text, /\/openapi\.json/);
  assert.match(text, /\/llms-full\.txt/);
  assert.match(text, /\/skills\/index\.json/);
  assert.match(text, /\/agents/);
  assert.match(text, /\/sourcing/);
  assert.match(text, /\/find\/prototype-sheet-metal-under-50/);
  assert.match(text, /\/shop\/neomek/);
  assert.match(text, /\/shop\/adcour/);
  assert.match(text, /\/shop\/gtr-manufacturing/);
  assert.match(text, /\/shop\/desert-precision/);
  assert.match(text, /\/compare\/sendcutsend-alternatives/);
  assert.match(text, /\/compare\/xometry-alternatives/);
  assert.match(text, /\/process\/cnc-machining/);
  assert.match(text, /\/moq\/1-10/);
  assert.match(text, /unpublished minimums/);
  const lowest = text.split("## Shops with the lowest published minimums")[1]?.split("## Catalog index")[0] ?? "";
  assert.match(lowest, /Published minimum/);
  assert.equal(/classified|Ask for MOQ|One-off OK/i.test(lowest), false);
  assert.match(text, /## Catalog index/);
  assert.match(text, /\/shop\/sendcutsend/);
  assert.match(text, /hasMcp=true/);
  assert.match(text, /dfmCheck=instant-automated/);
  assert.match(text, /\/shop\/rmfg/);
  assert.match(text, /\/shop\/pikkolo-assembly/);
});

test("rss.xml is RSS 2.0 for the blog", async () => {
  const response = rss();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /rss\+xml/);
  const xml = await response.text();
  assert.equal(xml, rssXml());
  assert.match(xml, /<rss version="2.0">/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/forty-eight-hour-rfq/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/mold-quote-tooling-lock-in/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/upfront-payment-small-batch-leverage/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/fifteen-person-machine-shops/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/published-minimums-74-shops/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/lot-charge-step-only-rfq/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/anodizing-masking-small-batch-cnc/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/clean-drc-not-fab-ready-pcb/);
  assert.match(xml, /https:\/\/lowmoq\.org\/blog\/ai-cad-quote-desk/);
  assert.equal(xml.includes("/notes"), false);
  assert.equal(xml.includes("<title>LOWMOQ —"), false);
  assert.equal(xml.includes("https://lowmoq.org/</link>"), false);
});

test("partner inquiry rejects a bad email and accepts a complete one", () => {
  const bad = parsePartner({ kind: "featured", name: "Ada", company: "Shop", email: "nope", notes: "Please feature the shop." });
  assert.equal(bad.ok, false);
  const good = parsePartner({
    kind: "sponsor",
    name: "Ada",
    company: "Shop",
    email: "Ada@Example.com",
    website: "https://example.com",
    notes: "We want the dispatch slot.",
  });
  assert.equal(good.ok, true);
  if (good.ok) assert.equal(good.value.email, "ada@example.com");
});

test("social preview image is a 1200 by 630 png", () => {
  const bytes = readFileSync("public/og.png");
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG");
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 630);
});
