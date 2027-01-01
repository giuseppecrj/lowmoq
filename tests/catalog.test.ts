import assert from "node:assert/strict";
import test from "node:test";
import { shops } from "../src/data/shops";
import { filterShops, parseState, stateToQuery } from "../src/lib/filter";
import { rfqChecklist } from "../src/lib/rfq";
import { validateShops } from "../src/lib/shop-schema";

test("directory has a real verified set and no invented social proof", () => {
  assert.deepEqual(validateShops(shops), []);
  assert.equal(shops.length, 113);
  assert.ok(
    shops.every(
      (shop) =>
        shop.lastVerified === "2026-12-18" ||
        shop.lastVerified === "2026-12-21" ||
        shop.lastVerified === "2026-12-22" ||
        shop.lastVerified === "2026-12-23" ||
        shop.lastVerified === "2026-12-24" ||
        shop.lastVerified === "2026-12-25" ||
        shop.lastVerified === "2026-12-27" ||
        shop.lastVerified === "2026-12-28" ||
        shop.lastVerified === "2026-12-29" ||
        shop.lastVerified === "2026-12-30" ||
        shop.lastVerified === "2026-12-31" ||
        shop.lastVerified === "2027-01-01",
    ),
  );
  for (const id of ["chatelet-manufacturing", "poeller-precision", "acclaim-aerospace", "cyber-city-circuits"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-21");
  }
  for (const id of ["center-tool-co", "allan-industries", "mrs-machining", "precisioncore-manufacturing"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-22");
  }
  for (const id of ["richardson-metals", "titan-works-manufacturing", "colky-manufacturing", "evolve-battery-systems"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-23");
  }
  for (const id of [
    "profile-precision-extrusions",
    "accubeam-laser-marking",
    "k-display",
    "cusack-electronics",
    "tracey-gear",
  ]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-24");
  }
  for (const id of ["neomek", "adcour", "gtr-manufacturing", "desert-precision"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-25");
  }
  for (const id of [
    "rmfg",
    "fabworks",
    "digital-metal",
    "slant-3d",
    "circuithub",
    "pluribus-manufacturing",
    "sierra-circuits",
    "osh-park",
    "polysynth",
    "austin-custom-cnc",
    "pikkolo-assembly",
  ]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-27");
  }
  for (const id of ["minalex", "uniflex", "bam-innovations", "steiner-metalworks", "mjm-manufacturing"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-28");
  }
  for (const id of [
    "meridian-laboratory",
    "bulldog-battery",
    "cutprintship",
    "american-laser-mark",
    "ipa-metall-werks",
  ]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-29");
  }
  for (const id of ["diamond-metal-finishing", "mobile-power-solutions"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-30");
  }
  for (const id of ["rimnetics", "batteryspace", "korzon-screen-printing", "arz-machining"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2026-12-31");
    assert.equal(shop.moqBasis, "classified");
  }
  for (const id of ["a-to-z-engraving", "abc-laser-engraving", "highland-rim-engraving"]) {
    const shop = shops.find((item) => item.id === id);
    assert.ok(shop, id);
    assert.equal(shop.lastVerified, "2027-01-01");
    assert.equal(shop.moqBasis, "published");
    assert.equal(shop.minMoq, 1);
    assert.ok(shop.processes.includes("laser-marking"));
  }
  assert.equal(shops.some((shop) => shop.id === "craftcloud" || shop.id === "ponoko" || shop.id === "traceframe"), false);
  const frontPanel = shops.find((shop) => shop.id === "front-panel-express");
  assert.ok(frontPanel);
  assert.equal(frontPanel.mcpUrl, undefined);
});

test("query params round-trip the example view", () => {
  const state = parseState({ process: "injection-molding", moq: "50-plus", state: "fl" });
  assert.deepEqual(state.processes, ["injection-molding"]);
  assert.equal(state.moq, "50-plus");
  const query = stateToQuery(state);
  assert.match(query, /process=injection-molding/);
  assert.match(query, /moq=50-plus/);
  assert.match(query, /state=fl/);
  const params = Object.fromEntries(new URLSearchParams(query.slice(1)));
  const again = parseState(params);
  assert.deepEqual(again.processes, ["injection-molding"]);
  assert.equal(again.moq, "50-plus");
  assert.deepEqual(again.states, ["FL"]);
  assert.equal(again.sort, "moq");
  assert.equal(again.view, "plate");
});

test("filters respect MOQ bands, state, and lowest-MOQ sort", () => {
  const oneOff = filterShops(shops, parseState({ moq: "1-10" }));
  assert.ok(oneOff.every((shop) => shop.moqBasis === "published" && shop.minMoq <= 10));
  assert.equal(oneOff.some((shop) => shop.id === "bokers"), false);
  assert.equal(oneOff.some((shop) => shop.id === "seaway-plastics"), false);
  assert.equal(oneOff.some((shop) => shop.moqBasis === "classified"), false);

  const floridaMolding = filterShops(shops, parseState({ process: "injection-molding", state: "fl" }));
  assert.ok(floridaMolding.some((shop) => shop.id === "seaway-plastics"));

  const both = filterShops(shops, parseState({ process: "cnc-machining,anodizing", mode: "all" }));
  assert.ok(both.every((shop) => shop.processes.includes("cnc-machining") && shop.processes.includes("anodizing")));

  const byMoq = filterShops(shops, parseState({}));
  const published = byMoq.filter((shop) => shop.moqBasis === "published");
  const unpublished = byMoq.filter((shop) => shop.moqBasis === "classified");
  assert.deepEqual(
    byMoq.map((shop) => shop.id),
    [...published, ...unpublished].map((shop) => shop.id),
  );
  for (let index = 1; index < published.length; index += 1) {
    assert.ok(published[index - 1].minMoq <= published[index].minMoq);
  }
  const fastest = filterShops(shops, parseState({ sort: "lead" }));
  assert.equal(fastest.length, shops.length);

  const search = filterShops(shops, parseState({ q: "greenpoint waterjet" }));
  assert.ok(search.some((shop) => shop.id === "meer-precision"));
});

test("order quantity matches published minimums and keeps unpublished shops behind a toggle", () => {
  const sheet = filterShops(shops, parseState({ process: "sheet-metal", qty: "25" }));
  assert.ok(sheet.length >= 10);
  assert.ok(sheet.every((shop) => shop.moqBasis === "published" && shop.minMoq <= 25));
  assert.ok(sheet.some((shop) => shop.id === "sendcutsend"));
  assert.equal(sheet.some((shop) => shop.id === "xometry"), false);

  const withUnpublished = filterShops(shops, parseState({ process: "sheet-metal", qty: "25", unpublished: "1" }));
  assert.ok(withUnpublished.length > sheet.length);
  assert.ok(withUnpublished.some((shop) => shop.id === "xometry"));

  const query = stateToQuery(parseState({ process: "sheet-metal", qty: "25", view: "ledger" }));
  assert.match(query, /qty=25/);
  assert.match(query, /view=ledger/);
});

test("Has MCP and DFM check filters keep verified agent-ready shops", () => {
  const mcp = filterShops(shops, parseState({ hasMcp: "1" }));
  assert.ok(mcp.length >= 7);
  assert.ok(mcp.every((shop) => Boolean(shop.mcpUrl)));
  assert.ok(mcp.some((shop) => shop.id === "osh-cut"));
  assert.ok(mcp.some((shop) => shop.id === "rmfg"));
  assert.equal(mcp.some((shop) => shop.id === "sendcutsend"), false);
  assert.equal(mcp.some((shop) => shop.id === "front-panel-express"), false);

  const instant = filterShops(shops, parseState({ dfmCheck: "instant-automated" }));
  assert.ok(instant.every((shop) => shop.dfmCheck === "instant-automated"));
  assert.ok(instant.some((shop) => shop.id === "osh-cut"));
  assert.ok(instant.some((shop) => shop.id === "polysynth"));

  const query = stateToQuery(parseState({ hasMcp: "true", dfmCheck: "cad-plugin", view: "ledger" }));
  assert.match(query, /hasMcp=1/);
  assert.match(query, /dfmCheck=cad-plugin/);
  assert.match(query, /view=ledger/);
});

test("RFQ checklist names the shop and a process-specific line", () => {
  const xcentric = shops.find((shop) => shop.id === "xcentric");
  assert.ok(xcentric);
  const text = rfqChecklist(xcentric);
  assert.match(text, /Xcentric/);
  assert.match(text, /resin grade/i);
  assert.match(text, /Quickparts|tool alloy/i);
});
