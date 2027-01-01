process.env.LOWMOQ_PGLITE = "memory";

import assert from "node:assert/strict";
import test from "node:test";
import { GET as shopList, OPTIONS as shopOptions } from "../src/app/api/shops/route";
import { GET as shopOne } from "../src/app/api/shops/[slug]/route";
import { POST as trackClick } from "../src/app/api/track/click/route";
import { POST as logRfq } from "../src/app/api/rfq/route";
import { GET as openapi } from "../src/app/openapi.json/route";
import { GET as llmsFull } from "../src/app/llms-full.txt/route";
import { metadata as agentsMetadata } from "../src/app/agents/page";
import { generateMetadata as findMetadata, generateStaticParams } from "../src/app/find/[slug]/page";
import { shops } from "../src/data/shops";
import { shopPageCopy } from "../src/lib/catalog";
import { findPageBySlug, publishedFindPages, findShops } from "../src/lib/find";
import { withUtm } from "../src/lib/outbound";
import { publicPaths } from "../src/lib/site";
import { closeLocalDb, sql } from "../src/lib/db";
import { parseClaim } from "../src/lib/validate";
import { parseRfqLead } from "../src/lib/rfq-lead";

test("outbound UTM tags preserve an existing query", () => {
  const tagged = withUtm("https://parts-badger.com/quote?foo=1", "directory");
  const url = new URL(tagged);
  assert.equal(url.searchParams.get("foo"), "1");
  assert.equal(url.searchParams.get("utm_source"), "lowmoq");
  assert.equal(url.searchParams.get("utm_medium"), "directory");
  assert.equal(withUtm("not a url", "directory"), "not a url");
});

test("public shop API filters, tags agent links, and 404s unknown slugs", async () => {
  const options = shopOptions();
  assert.equal(options.status, 204);
  assert.equal(options.headers.get("access-control-allow-origin"), "*");

  const response = shopList(new Request("https://lowmoq.org/api/shops?process=cnc-machining&directOnly=true&maxMoq=1"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  assert.match(response.headers.get("cache-control") ?? "", /max-age=300/);
  const payload = (await response.json()) as {
    count: number;
    source: string;
    shops: {
      slug: string;
      kind: string;
      publishedMoq: number | null;
      websiteUrl: string;
      lowmoqUrl: string;
      rfqEmail: string | null;
      acceptedFormats: string[];
      quoteMethod: string | null;
      mcpUrl: string | null;
      hasMcp: boolean;
      dfmCheck: string | null;
    }[];
  };
  assert.equal(payload.source, "https://lowmoq.org");
  assert.ok(payload.count >= 1);
  assert.ok(payload.shops.every((shop) => shop.kind === "floor" && shop.publishedMoq !== null && shop.publishedMoq <= 1));
  assert.ok(payload.shops.some((shop) => shop.slug === "partsbadger"));
  const badger = payload.shops.find((shop) => shop.slug === "partsbadger");
  assert.ok(badger);
  assert.match(badger.websiteUrl, /utm_source=lowmoq/);
  assert.match(badger.websiteUrl, /utm_medium=agent/);
  assert.equal(badger.lowmoqUrl, "https://lowmoq.org/shop/partsbadger");
  assert.equal(badger.rfqEmail, "sales@parts-badger.com");
  assert.deepEqual(badger.acceptedFormats, []);
  assert.equal(badger.quoteMethod, "instant-quote");
  assert.equal(badger.hasMcp, false);
  assert.equal(badger.mcpUrl, null);

  const mcpList = shopList(new Request("https://lowmoq.org/api/shops?hasMcp=true"));
  const mcpPayload = (await mcpList.json()) as {
    shops: { slug: string; mcpUrl: string | null; hasMcp: boolean; dfmCheck: string | null }[];
  };
  assert.ok(mcpPayload.shops.length >= 7);
  assert.ok(mcpPayload.shops.every((shop) => shop.hasMcp && shop.mcpUrl));
  assert.ok(mcpPayload.shops.some((shop) => shop.slug === "osh-cut" && shop.mcpUrl === "https://app.oshcut.com/api/mcp"));
  assert.equal(mcpPayload.shops.some((shop) => shop.slug === "front-panel-express"), false);

  const dfmList = shopList(new Request("https://lowmoq.org/api/shops?dfmCheck=instant-automated"));
  const dfmPayload = (await dfmList.json()) as { shops: { slug: string; dfmCheck: string | null }[] };
  assert.ok(dfmPayload.shops.every((shop) => shop.dfmCheck === "instant-automated"));
  assert.ok(dfmPayload.shops.some((shop) => shop.slug === "rmfg"));

  const osh = await shopOne(new Request("https://lowmoq.org/api/shops/osh-cut"), {
    params: Promise.resolve({ slug: "osh-cut" }),
  });
  const oshPayload = (await osh.json()) as {
    shop: { mcpUrl: string | null; mcpAuth: string | null; llmsTxtUrl: string | null; dfmCheck: string | null; hasMcp: boolean };
  };
  assert.equal(oshPayload.shop.mcpUrl, "https://app.oshcut.com/api/mcp");
  assert.equal(oshPayload.shop.mcpAuth, "keyless");
  assert.equal(oshPayload.shop.llmsTxtUrl, "https://www.oshcut.com/llms.txt");
  assert.equal(oshPayload.shop.dfmCheck, "instant-automated");
  assert.equal(oshPayload.shop.hasMcp, true);

  const one = await shopOne(new Request("https://lowmoq.org/api/shops/partsbadger"), {
    params: Promise.resolve({ slug: "partsbadger" }),
  });
  assert.equal(one.status, 200);
  const missing = await shopOne(new Request("https://lowmoq.org/api/shops/no-such-shop"), {
    params: Promise.resolve({ slug: "no-such-shop" }),
  });
  assert.equal(missing.status, 404);
});

test("openapi, llms-full, find pages, and agents path are published", async () => {
  const spec = await openapi().json();
  assert.equal(spec.openapi, "3.1.0");
  assert.ok(spec.paths["/api/shops"]);
  assert.ok(spec.paths["/api/shops/{slug}"]);
  assert.ok(spec.paths["/api/mcp"]);
  assert.ok(spec.paths["/api/shops"].get.parameters.some((item: { name: string }) => item.name === "hasMcp"));
  assert.ok(spec.paths["/api/shops"].get.parameters.some((item: { name: string }) => item.name === "dfmCheck"));

  const full = await llmsFull().text();
  assert.match(full, /## PartsBadger/);
  assert.match(full, /Published MOQ: 1/);
  assert.match(full, /RFQ email: sales@parts-badger.com/);
  assert.match(full, /Quote intake: instant-quote/);
  assert.match(full, /## OSH Cut/);
  assert.match(full, /MCP URL: https:\/\/app\.oshcut\.com\/api\/mcp/);
  assert.match(full, /DFM check: instant-automated/);
  assert.match(full, /https:\/\/lowmoq\.org\/skills\/index\.json/);
  assert.equal(full.includes("classified"), false);
  assert.equal((full.match(/^## /gm) ?? []).length, shops.length);

  const pages = publishedFindPages();
  assert.ok(pages.length >= 3);
  for (const page of pages) assert.ok(findShops(page).length >= 3);
  assert.equal(pages.some((page) => page.slug === "itar-low-moq-cnc"), true);
  assert.equal(pages.some((page) => page.slug === "as9100-low-moq-machining"), true);
  assert.equal(pages.some((page) => page.slug === "no-minimum-us-pcb-assembly"), true);

  const paths = publicPaths();
  assert.ok(paths.includes("/agents"));
  assert.ok(paths.includes("/find/prototype-sheet-metal-under-50"));
  assert.ok(paths.includes("/find/short-run-us-injection-molding"));
  assert.ok(paths.includes("/find/small-batch-3d-printing-usa"));
  assert.ok(paths.includes("/find/itar-low-moq-cnc"));
  assert.ok(paths.includes("/find/as9100-low-moq-machining"));
  assert.ok(paths.includes("/find/no-minimum-us-pcb-assembly"));
  assert.ok(paths.includes("/find/low-moq-us-laser-marking"));
  assert.ok(paths.includes("/process/laser-marking"));
});

test("partsbadger metadata leads with published facts", () => {
  const shop = shops.find((item) => item.id === "partsbadger");
  assert.ok(shop);
  const copy = shopPageCopy(shop);
  assert.match(copy.title, /^PartsBadger — CNC machining, MOQ 1, Cedarburg, WI$/);
  assert.ok(copy.title.length <= 60);
  assert.ok(copy.description.length <= 155);
  assert.match(copy.description, /Published minimum 1/);
  assert.match(copy.description, /AS9100D/);
  assert.match(copy.description, /Cedarburg, WI/);
  assert.match(copy.description, /Direct RFQ/);
  assert.equal(/instant quote/i.test(`${copy.title} ${copy.description}`), false);
});

test("RFQ lead parser keeps direct shops and rejects a network", () => {
  const good = parseRfqLead({
    process: "cnc-machining",
    material: "6061-T6",
    quantity: "25",
    repeatVolume: "200",
    toleranceFinish: "Two bores at ±0.001 in",
    cadReady: "yes",
    targetDate: "2027-01-15",
    shopSlugs: ["partsbadger"],
  });
  assert.equal(good.ok, true);
  const network = parseRfqLead({
    process: "cnc-machining",
    material: "6061-T6",
    quantity: "25",
    repeatVolume: "200",
    toleranceFinish: "Two bores at ±0.001 in",
    cadReady: "yes",
    targetDate: "2027-01-15",
    shopSlugs: ["xometry"],
  });
  assert.equal(network.ok, false);
});

test("agents and find pages publish canonical metadata", async () => {
  assert.equal(agentsMetadata.alternates?.canonical, "https://lowmoq.org/agents");
  assert.match(String(agentsMetadata.title), /LOWMOQ for AI Agents/);

  const params = generateStaticParams().map((item) => item.slug);
  assert.deepEqual(params.sort(), [
    "as9100-low-moq-machining",
    "itar-low-moq-cnc",
    "low-moq-us-laser-marking",
    "no-minimum-us-pcb-assembly",
    "prototype-sheet-metal-under-50",
    "short-run-us-injection-molding",
    "small-batch-3d-printing-usa",
  ]);
  assert.equal(findPageBySlug("itar-low-moq-cnc")?.slug, "itar-low-moq-cnc");
  const meta = await findMetadata({ params: Promise.resolve({ slug: "prototype-sheet-metal-under-50" }) });
  assert.equal(meta.alternates?.canonical, "https://lowmoq.org/find/prototype-sheet-metal-under-50");
});

test("click tracking returns 204 and RFQ logging validates the packet", async () => {
  const click = await trackClick(
    new Request("https://lowmoq.org/api/track/click", {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "same-origin" },
      body: JSON.stringify({
        shopSlug: "partsbadger",
        sourcePath: "/shop/partsbadger",
        targetUrl: withUtm("https://parts-badger.com/", "directory"),
      }),
    }),
  );
  assert.equal(click.status, 204);
  const logged = await sql<{ shop_slug: string; target_url: string }>(
    "select shop_slug, target_url from outbound_clicks where shop_slug = $1 order by created_at desc limit 1",
    ["partsbadger"],
  );
  assert.equal(logged[0]?.shop_slug, "partsbadger");
  assert.match(logged[0]?.target_url ?? "", /utm_medium=directory/);

  const rfqClick = await trackClick(
    new Request("https://lowmoq.org/api/track/click", {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "same-origin" },
      body: JSON.stringify({
        shopSlug: "meer-precision",
        sourcePath: "/shop/meer-precision",
        source: "rfq_mailto",
        targetUrl: "mailto:info@meerprecision.com?subject=RFQ&body=Quantity",
      }),
    }),
  );
  assert.equal(rfqClick.status, 204);
  const rfqLogged = await sql<{ shop_slug: string; target_url: string }>(
    "select shop_slug, target_url from outbound_clicks where shop_slug = $1 order by created_at desc limit 1",
    ["meer-precision"],
  );
  assert.equal(rfqLogged[0]?.shop_slug, "meer-precision");
  assert.match(rfqLogged[0]?.target_url ?? "", /^mailto:info@meerprecision.com/);

  const refused = await logRfq(
    new Request("https://lowmoq.org/api/rfq", {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "same-origin" },
      body: JSON.stringify({ process: "cnc-machining", shopSlugs: ["xometry"] }),
    }),
  );
  assert.equal(refused.status, 400);

  const shop = shops.find((item) => item.id === "partsbadger");
  assert.ok(shop);
  const claim = parseClaim(
    {
      shopId: shop.id,
      name: "Ada Owner",
      role: "Owner",
      email: "owner@parts-badger.com",
      sweetSpot: "6061 aluminum 3-axis parts, 10–100 pcs, 5-day turn",
    },
    shop,
  );
  assert.equal(claim.ok, true);
  if (claim.ok) assert.match(claim.value.sweetSpot ?? "", /6061/);
  await closeLocalDb();
});
