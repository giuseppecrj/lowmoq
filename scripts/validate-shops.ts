import { shops } from "../src/data/shops";
import { validateShops } from "../src/lib/shop-schema";

const errors = validateShops(shops);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  console.error(`validate: ${errors.length} error(s)`);
  process.exit(1);
}
console.log(`validate: ${shops.length} shops ok`);
