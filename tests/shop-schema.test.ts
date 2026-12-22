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
