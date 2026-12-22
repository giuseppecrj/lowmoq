import assert from "node:assert/strict";
import test from "node:test";
import { shops } from "../src/data/shops";
import { buildRfqText, EMPTY_RFQ, rfqDeliverables } from "../src/lib/buyer";
import { moqLabel } from "../src/lib/catalog";
import { shopsForMoq } from "../src/lib/site";

test("unpublished minimums are not labeled as one-off floors", () => {
  const accumold = shops.find((shop) => shop.id === "accumold");
  assert.ok(accumold);
  assert.equal(moqLabel(accumold), "Minimum order not published");
  assert.equal(shopsForMoq("1-10").some((shop) => shop.id === "accumold"), false);
});

test("RFQ deliverables follow the process and omit empty fields", () => {
  const finalRow = shops.find((shop) => shop.id === "final-row");
  const advanced = shops.find((shop) => shop.id === "advanced-pcb");
  const sendcutsend = shops.find((shop) => shop.id === "sendcutsend");
  assert.ok(finalRow && advanced && sendcutsend);

  const apparel = buildRfqText({ ...EMPTY_RFQ, process: "Soft goods", quantity: "40" }, finalRow);
  assert.match(apparel, /tech pack/i);
  assert.match(apparel, /size breakdown/i);
  assert.equal(/STEP/i.test(apparel), false);
  assert.equal(apparel.includes("(not named)"), false);

  const pcb = rfqDeliverables("PCB", advanced);
  assert.match(pcb, /Gerber|ODB\+\+/);

  const metal = rfqDeliverables("Sheet metal", sendcutsend);
  assert.match(metal, /STEP/);

  const neutral = buildRfqText({ ...EMPTY_RFQ, process: "Sheet metal", quantity: "25" });
  assert.equal(neutral.includes("SendCutSend"), false);
  assert.equal(neutral.includes("https://"), false);

  const below = buildRfqText({ ...EMPTY_RFQ, process: "Soft goods", quantity: "10" }, finalRow);
  assert.match(below, /below the published minimum of 40/);
});
