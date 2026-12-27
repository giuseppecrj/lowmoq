import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { shops } from "../src/data/shops";
import { shopPageCopy } from "../src/lib/catalog";
import { apexRedirectFromRequest, wwwRequestToApexLocation, wwwToApexLocation } from "../src/lib/host-redirect";
import { pageMeta } from "../src/lib/meta";
import { absoluteUrl, canonicalPath } from "../src/lib/site";
import { config, proxy } from "../src/proxy";

test("www.lowmoq.org maps to the apex URL and keeps path and query", () => {
  assert.equal(wwwToApexLocation("www.lowmoq.org", "/", "?view=ledger"), "https://lowmoq.org/?view=ledger");
  assert.equal(
    wwwToApexLocation("WWW.LOWMOQ.ORG:443", "/shop/partsbadger", "?utm_source=gsc"),
    "https://lowmoq.org/shop/partsbadger?utm_source=gsc",
  );
  assert.equal(wwwToApexLocation("lowmoq.org", "/", "?view=ledger"), null);
  assert.equal(wwwToApexLocation("lowmoq.example", "/", ""), null);
  assert.equal(
    wwwRequestToApexLocation(["127.0.0.1:8787", "www.lowmoq.org"], "/", "?view=ledger"),
    "https://lowmoq.org/?view=ledger",
  );
});

test("Worker requests on www redirect to the apex URL", () => {
  assert.equal(
    apexRedirectFromRequest(new Request("https://www.lowmoq.org/?view=ledger")),
    "https://lowmoq.org/?view=ledger",
  );
  assert.equal(
    apexRedirectFromRequest(new Request("https://www.lowmoq.org/shop/partsbadger?utm_source=gsc")),
    "https://lowmoq.org/shop/partsbadger?utm_source=gsc",
  );
  assert.equal(apexRedirectFromRequest(new Request("https://lowmoq.org/?view=ledger")), null);
});

test("proxy issues a 301 from www to the apex host", () => {
  const redirected = proxy(new NextRequest("https://www.lowmoq.org/?view=ledger"));
  assert.equal(redirected.status, 301);
  assert.equal(redirected.headers.get("location"), "https://lowmoq.org/?view=ledger");

  const shop = proxy(new NextRequest("https://www.lowmoq.org/shop/partsbadger"));
  assert.equal(shop.status, 301);
  assert.equal(shop.headers.get("location"), "https://lowmoq.org/shop/partsbadger");

  const apex = proxy(new NextRequest("https://lowmoq.org/?view=ledger"));
  assert.equal(apex.status, 200);
  assert.equal(apex.headers.get("location"), null);
});

test("proxy matcher covers the homepage and shop paths", () => {
  assert.ok(config.matcher.includes("/"));
  assert.ok(config.matcher.some((pattern) => pattern.includes("(?!_next/static")));
});

test("canonical URLs stay on the apex host and drop view-mode query params", () => {
  assert.equal(canonicalPath("/?view=ledger"), "/");
  assert.equal(absoluteUrl("/?view=ledger"), "https://lowmoq.org/");
  assert.equal(absoluteUrl("/shop/partsbadger?view=ledger"), "https://lowmoq.org/shop/partsbadger");
  const home = pageMeta({
    title: "LOWMOQ",
    description: "Directory",
    path: "/?view=ledger",
  });
  assert.equal(home.alternates?.canonical, "https://lowmoq.org/");
  assert.equal(home.openGraph?.url, "https://lowmoq.org/");
});

test("homepage and shop metadata use the apex canonical", async () => {
  const { generateMetadata: homeMetadata } = await import("../src/app/page");
  const home = await homeMetadata({ searchParams: Promise.resolve({ view: "ledger" }) });
  assert.equal(home.alternates?.canonical, "https://lowmoq.org/");

  const { generateMetadata: shopMetadata } = await import("../src/app/shop/[slug]/page");
  const shop = await shopMetadata({ params: Promise.resolve({ slug: "partsbadger" }) });
  assert.equal(shop.alternates?.canonical, "https://lowmoq.org/shop/partsbadger");
  assert.equal(shop.title, "PartsBadger — CNC machining, MOQ 1, Cedarburg, WI");
  assert.match(String(shop.description), /Published minimum 1/);
  assert.ok(String(shop.title).length <= 60);
  assert.ok(String(shop.description).length <= 155);
});

test("every shop title and description stay within snippet limits", () => {
  for (const shop of shops) {
    const copy = shopPageCopy(shop);
    assert.ok(copy.title.startsWith(shop.name), shop.id);
    assert.ok(copy.title.length <= 60, `${shop.id} title ${copy.title.length}: ${copy.title}`);
    assert.ok(copy.description.length <= 155, `${shop.id} description ${copy.description.length}: ${copy.description}`);
    if (shop.state) assert.match(copy.description, new RegExp(shop.state));
    else assert.match(copy.description, /Minimum order is not published|Published minimum/);
    if (shop.moqBasis === "published") {
      assert.match(`${copy.title} ${copy.description}`, new RegExp(`(?:MOQ|minimum) ${shop.minMoq}`));
    } else {
      assert.equal(copy.title.includes(`MOQ ${shop.minMoq}`), false, shop.id);
      assert.match(copy.description, /Minimum order is not published/);
    }
  }
});
