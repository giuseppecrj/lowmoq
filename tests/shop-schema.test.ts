import assert from "node:assert/strict";
import test from "node:test";
import { shops } from "../src/data/shops";
import { validateShops } from "../src/lib/shop-schema";

test("schema rejects a duplicate slug and a bad state", () => {
  const shop = shops[0];
  const errors = validateShops([
    shop,
    { ...shop, code: "99" },
    { ...shop, id: "other-shop", code: "98", state: "ZZ", region: "West", city: "Nowhere", address: undefined },
  ]);
  assert.ok(errors.some((error) => error.includes("duplicate slug")));
  assert.ok(errors.some((error) => error.includes("US postal code")));
});

test("schema accepts verified RFQ fields and rejects a bad email or format", () => {
  assert.deepEqual(validateShops(shops), []);
  const meer = shops.find((shop) => shop.id === "meer-precision");
  const apple = shops.find((shop) => shop.id === "apple-rubber");
  assert.ok(meer && apple);
  assert.equal(meer.rfqEmail, "info@meerprecision.com");
  assert.deepEqual(meer.acceptedFormats, ["AI", "DWG", "DXF"]);
  assert.equal(meer.quoteMethod, "email-only");
  assert.equal(apple.rfqEmail, undefined);
  assert.deepEqual(apple.acceptedFormats, ["PDF"]);

  const badEmail = validateShops([{ ...meer, rfqEmail: "not-an-email" }]);
  assert.ok(badEmail.some((error) => error.includes("rfqEmail")));
  const badFormat = validateShops([{ ...meer, acceptedFormats: ["DXF", ""] }]);
  assert.ok(badFormat.some((error) => error.includes("acceptedFormats")));
  const badMethod = validateShops([{ ...meer, quoteMethod: "phone" as typeof meer.quoteMethod }]);
  assert.ok(badMethod.some((error) => error.includes("quoteMethod")));
  const leaked = validateShops([{ ...meer, notes: `${meer.notes} Write hidden@example.com.` }]);
  assert.ok(leaked.some((error) => error.includes("email address")));
  const badMcp = validateShops([{ ...meer, mcpUrl: "http://example.com/mcp", mcpAuth: "keyless" }]);
  assert.ok(badMcp.some((error) => error.includes("mcpUrl")));
});
