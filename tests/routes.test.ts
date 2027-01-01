import assert from "node:assert/strict";
import test from "node:test";
import { shops } from "../src/data/shops";
import { PROCESS_GROUPS, PROCESSES, leadBand, moqTier } from "../src/lib/catalog";
import { jsonLdScript } from "../src/lib/jsonld";
import { canonicalMalformedPath } from "../src/lib/malformed-path";
import { publicPaths } from "../src/lib/site";
import { emailMatchesShop, parseClaim, parseIntake, parseSubscribe } from "../src/lib/validate";

test("MOQ bands do not overlap", () => {
  assert.equal(moqTier(1), "1-10");
  assert.equal(moqTier(10), "1-10");
  assert.equal(moqTier(11), "11-50");
  assert.equal(moqTier(50), "11-50");
  assert.equal(moqTier(51), "50-plus");
});

test("lead band uses the earlier unit", () => {
  assert.equal(leadBand("5 days"), "days");
  assert.equal(leadBand("about 4–6 weeks"), "weeks");
  assert.equal(leadBand("Quoted. A calendar count is not printed."), "quoted");
  assert.equal(leadBand("2 days, then 3 weeks for the tool"), "days");
  assert.equal(leadBand("A person reviews every order within 1 business day. The ship date comes with the price."), "quoted");
});

test("every process is in a group and public paths are unique", () => {
  const grouped = new Set(PROCESS_GROUPS.flatMap((group) => group.ids));
  for (const process of PROCESSES) assert.ok(grouped.has(process.id));
  const paths = publicPaths();
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.includes("/"));
  assert.ok(paths.includes("/submit"));
  assert.ok(paths.includes("/partner"));
  assert.ok(paths.includes("/sourcing"));
  assert.ok(paths.includes("/blog"));
  assert.ok(paths.includes("/blog/starship-stainless"));
  assert.ok(paths.includes("/blog/small-batch-plastics"));
  assert.ok(paths.includes("/blog/forty-eight-hour-rfq"));
  assert.ok(paths.includes("/blog/instant-quote-tolerance-trap"));
  assert.ok(paths.includes("/blog/upfront-payment-small-batch-leverage"));
  assert.ok(paths.includes("/blog/fifteen-person-machine-shops"));
  assert.ok(paths.includes("/blog/published-minimums-74-shops"));
  assert.ok(paths.includes("/blog/lot-charge-step-only-rfq"));
  assert.ok(paths.includes("/blog/anodizing-masking-small-batch-cnc"));
  assert.ok(paths.includes("/blog/clean-drc-not-fab-ready-pcb"));
  assert.ok(paths.includes("/blog/ai-cad-quote-desk"));
  assert.ok(paths.includes("/blog/resin-minimum-molding-moq"));
  assert.ok(paths.includes("/blog/blanket-po-vs-extra-stock"));
  assert.ok(paths.includes("/find/short-run-us-injection-molding"));
  assert.ok(paths.includes("/process/urethane-casting"));
  assert.ok(paths.includes("/process/injection-molding"));
  assert.ok(paths.includes("/shop/armstrong-rm"));
  assert.ok(paths.includes("/shop/harbec"));
  assert.ok(paths.includes("/shop/crescent-industries"));
  assert.ok(paths.includes("/process/anodizing"));
  assert.ok(paths.includes("/agents"));
  assert.equal(paths.some((path) => path === "/notes" || path.startsWith("/notes/")), false);
  assert.ok(paths.includes("/compare/sendcutsend-alternatives"));
  assert.ok(paths.includes("/compare/xometry-alternatives"));
  assert.ok(paths.includes("/moq/1-10"));
  assert.ok(paths.includes("/moq/11-50"));
  assert.ok(paths.includes("/moq/50-plus"));
  assert.ok(paths.includes("/process/cnc-machining"));
  assert.ok(paths.includes("/process/casting"));
  assert.ok(paths.includes("/state/ny"));
  assert.ok(paths.includes("/state/ga"));
  assert.ok(paths.includes("/state/sc"));
  assert.ok(paths.includes("/state/mo"));
  assert.ok(paths.includes("/state/il"));
  assert.ok(paths.includes("/state/wi"));
  assert.ok(paths.includes("/state/ct"));
  assert.ok(paths.includes("/state/fl"));
  assert.ok(paths.includes("/state/tn"));
  assert.ok(paths.includes("/state/ri"));
  assert.ok(paths.includes("/shop/chatelet-manufacturing"));
  assert.ok(paths.includes("/shop/poeller-precision"));
  assert.ok(paths.includes("/shop/acclaim-aerospace"));
  assert.ok(paths.includes("/shop/cyber-city-circuits"));
  assert.ok(paths.includes("/shop/center-tool-co"));
  assert.ok(paths.includes("/shop/allan-industries"));
  assert.ok(paths.includes("/shop/mrs-machining"));
  assert.ok(paths.includes("/shop/precisioncore-manufacturing"));
  assert.ok(paths.includes("/shop/richardson-metals"));
  assert.ok(paths.includes("/shop/titan-works-manufacturing"));
  assert.ok(paths.includes("/shop/colky-manufacturing"));
  assert.ok(paths.includes("/shop/evolve-battery-systems"));
  assert.ok(paths.includes("/shop/profile-precision-extrusions"));
  assert.ok(paths.includes("/shop/accubeam-laser-marking"));
  assert.ok(paths.includes("/shop/k-display"));
  assert.ok(paths.includes("/shop/cusack-electronics"));
  assert.ok(paths.includes("/shop/tracey-gear"));
  assert.ok(paths.includes("/shop/neomek"));
  assert.ok(paths.includes("/shop/adcour"));
  assert.ok(paths.includes("/shop/gtr-manufacturing"));
  assert.ok(paths.includes("/shop/desert-precision"));
  assert.ok(paths.includes("/shop/rmfg"));
  assert.ok(paths.includes("/shop/fabworks"));
  assert.ok(paths.includes("/shop/digital-metal"));
  assert.ok(paths.includes("/shop/slant-3d"));
  assert.ok(paths.includes("/shop/circuithub"));
  assert.ok(paths.includes("/shop/pluribus-manufacturing"));
  assert.ok(paths.includes("/shop/sierra-circuits"));
  assert.ok(paths.includes("/shop/osh-park"));
  assert.ok(paths.includes("/shop/polysynth"));
  assert.ok(paths.includes("/shop/austin-custom-cnc"));
  assert.ok(paths.includes("/shop/pikkolo-assembly"));
  assert.ok(paths.includes("/shop/minalex"));
  assert.ok(paths.includes("/shop/uniflex"));
  assert.ok(paths.includes("/shop/bam-innovations"));
  assert.ok(paths.includes("/shop/steiner-metalworks"));
  assert.ok(paths.includes("/shop/mjm-manufacturing"));
  assert.ok(paths.includes("/shop/meridian-laboratory"));
  assert.ok(paths.includes("/shop/bulldog-battery"));
  assert.ok(paths.includes("/shop/cutprintship"));
  assert.ok(paths.includes("/shop/american-laser-mark"));
  assert.ok(paths.includes("/shop/ipa-metall-werks"));
  assert.ok(paths.includes("/shop/diamond-metal-finishing"));
  assert.ok(paths.includes("/shop/mobile-power-solutions"));
  assert.ok(paths.includes("/shop/rimnetics"));
  assert.ok(paths.includes("/shop/batteryspace"));
  assert.ok(paths.includes("/shop/korzon-screen-printing"));
  assert.ok(paths.includes("/shop/arz-machining"));
  assert.ok(paths.includes("/shop/a-to-z-engraving"));
  assert.ok(paths.includes("/shop/abc-laser-engraving"));
  assert.ok(paths.includes("/shop/highland-rim-engraving"));
  assert.ok(paths.includes("/process/laser-marking"));
  assert.ok(paths.includes("/find/low-moq-us-laser-marking"));
  assert.equal(paths.includes("/state/"), false);
  assert.ok(paths.includes(`/shop/${shops[0]?.id}`));
  assert.equal(paths.some((path) => path.startsWith("/desk") || path.startsWith("/api")), false);
});

test("malformed alert paths redirect only when the slug prefix is real", () => {
  assert.equal(
    canonicalMalformedPath("/shop/xometry&source=alertsmail"),
    "/shop/xometry?source=alertsmail",
  );
  assert.equal(
    canonicalMalformedPath("/shop/xometry%26source=alertsmail"),
    "/shop/xometry?source=alertsmail",
  );
  assert.equal(canonicalMalformedPath("/shop/xometry"), null);
  assert.equal(canonicalMalformedPath("/shop/does-not-exist&foo=bar"), null);
  assert.equal(
    canonicalMalformedPath("/blog/starship-stainless&utm_source=alertsmail"),
    "/blog/starship-stainless?utm_source=alertsmail",
  );
  assert.equal(
    canonicalMalformedPath("/notes/starship-stainless&utm_source=alertsmail"),
    "/notes/starship-stainless?utm_source=alertsmail",
  );
});

test("JSON-LD escapes a raw less-than", () => {
  const script = jsonLdScript({ name: "a < b" });
  assert.equal(script.includes("<"), false);
  assert.match(script, /\\u003c/);
});

test("intake rejects an unknown state and accepts a complete filing", () => {
  const bad = parseIntake({
    shopName: "Bench",
    website: "https://example.com",
    city: "Troy",
    state: "ZZ",
    processes: ["cnc-machining"],
    minMoq: 1,
    leadTime: "5 days",
    contactEmail: "a@example.com",
    note: "A real shop note.",
  });
  assert.equal(bad.ok, false);

  const good = parseIntake({
    shopName: "Bench",
    website: "https://example.com/shop",
    city: "Troy",
    state: "ny",
    processes: "cnc-machining,pcb",
    minMoq: "4",
    leadTime: "5 days",
    contactEmail: "A@Example.com",
    note: "Checked the public site.",
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.value.state, "NY");
    assert.deepEqual(good.value.processes, ["cnc-machining", "pcb"]);
    assert.equal(good.value.minMoq, 4);
    assert.equal(good.value.contactEmail, "a@example.com");
  }

  const short = parseIntake({
    website: "https://www.example-shop.com/quote",
    contactEmail: "Owner@Example-Shop.com",
  });
  assert.equal(short.ok, true);
  if (short.ok) {
    assert.equal(short.value.shopName, "example-shop.com");
    assert.equal(short.value.contactEmail, "owner@example-shop.com");
    assert.equal(short.value.city, null);
    assert.equal(short.value.state, null);
    assert.deepEqual(short.value.processes, []);
    assert.equal(short.value.minMoq, null);
    assert.equal(short.value.note, null);
  }
});

test("a claim on a foreign email needs a domain note", () => {
  const shop = shops[0];
  assert.ok(shop);
  assert.equal(emailMatchesShop("owner@gmail.com", shop.websiteUrl), false);
  const refused = parseClaim(
    {
      shopId: shop.id,
      name: "Ada Owner",
      role: "Owner",
      email: "ada@gmail.com",
      specUpdate: "Current floor is still one piece.",
    },
    shop,
  );
  assert.equal(refused.ok, false);
  const filed = parseClaim(
    {
      shopId: shop.id,
      name: "Ada Owner",
      role: "Owner",
      email: "ada@gmail.com",
      domainNote: "The shop inbox is a shared mailbox.",
      specUpdate: "Current floor is still one piece.",
    },
    shop,
  );
  assert.equal(filed.ok, true);
  const claimOnly = parseClaim(
    {
      shopId: shop.id,
      name: "Ada Owner",
      role: "Owner",
      email: `owner@${new URL(shop.websiteUrl).hostname.replace(/^www\./, "")}`,
    },
    shop,
  );
  assert.equal(claimOnly.ok, true);
});

test("homepage query variants canonicalize to the apex homepage", async () => {
  const { generateMetadata } = await import("../src/app/page");
  for (const search of [{}, { view: "ledger" }, { process: "cnc-machining" }, { moq: "1-10" }, { qty: "25" }]) {
    const meta = await generateMetadata({ searchParams: Promise.resolve(search) });
    assert.equal(meta.alternates?.canonical, "https://lowmoq.org/");
  }
});

test("subscribe keeps a same-site path and drops an off-site one", () => {
  const listed = parseSubscribe({ email: "Ada@Example.com", sourcePath: "/blog/starship-stainless" });
  assert.equal(listed.ok, true);
  if (listed.ok) {
    assert.equal(listed.email, "ada@example.com");
    assert.equal(listed.sourcePath, "/blog/starship-stainless");
  }
  const rejected = parseSubscribe({ email: "ada@example.com", sourcePath: "https://evil.example/phish" });
  assert.equal(rejected.ok, true);
  if (rejected.ok) assert.equal(rejected.sourcePath, "/");
});
