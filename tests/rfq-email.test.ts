import assert from "node:assert/strict";
import test from "node:test";
import { shops } from "../src/data/shops";
import { buildRfqEmail, isShopMailto } from "../src/lib/rfq-email";

test("buildRfqEmail names accepted formats and the catalog source", () => {
  const meer = shops.find((shop) => shop.id === "meer-precision");
  const spark = shops.find((shop) => shop.id === "protospark");
  assert.ok(meer && spark);

  const filled = buildRfqEmail(meer, {
    process: "cnc-machining",
    quantity: "8",
    material: "6061-T6, clear anodize",
    targetDate: "2027-01-20",
    notes: "Need the holes held.",
  });
  assert.equal(filled.to, "info@meerprecision.com");
  assert.deepEqual(filled.acceptedFormats, ["AI", "DWG", "DXF"]);
  assert.match(filled.subject, /CNC machining/);
  assert.match(filled.body, /Quantity: 8/);
  assert.match(filled.body, /Material \/ finish: 6061-T6, clear anodize/);
  assert.match(filled.body, /Critical tolerances \(only where needed\):/);
  assert.match(filled.body, /Target ship date: 2027-01-20/);
  assert.match(filled.body, /Files attached: AI \/ DWG \/ DXF/);
  assert.match(filled.body, /Notes: Need the holes held./);
  assert.match(filled.body, /Found via lowmoq.org/);
  assert.equal(isShopMailto(filled.mailtoUrl, "info@meerprecision.com"), true);

  const fallback = buildRfqEmail(spark);
  assert.equal(fallback.to, "");
  assert.equal(fallback.mailtoUrl, "");
  assert.match(fallback.body, /Files attached: STEP \/ 2D PDF/);
});
