import assert from "node:assert/strict";
import test from "node:test";
import { POST as partner } from "../src/app/api/partner/route";

const body = {
  kind: "featured",
  name: "Ada",
  company: "Shop",
  email: "ada@example.com",
  notes: "Please feature the shop.",
};

test("partner route refuses a cross-site post", async () => {
  const refused = await partner(
    new Request("https://lowmoq.org/api/partner", {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" },
      body: JSON.stringify(body),
    }),
  );
  assert.equal(refused.status, 403);
});

test("partner route refuses a short note and a filled honeypot stays quiet", async () => {
  const short = await partner(
    new Request("https://lowmoq.org/api/partner", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://lowmoq.org" },
      body: JSON.stringify({ ...body, notes: "short" }),
    }),
  );
  assert.equal(short.status, 400);

  const trapped = await partner(
    new Request("https://lowmoq.org/api/partner", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://lowmoq.org" },
      body: JSON.stringify({ ...body, company_fax: "http://spam.example" }),
    }),
  );
  assert.equal(trapped.status, 200);
});

test("partner route refuses a body over 32KB", async () => {
  const huge = await partner(
    new Request("https://lowmoq.org/api/partner", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://lowmoq.org",
        "content-length": String(40 * 1024),
      },
      body: JSON.stringify({ ...body, notes: "x".repeat(40 * 1024) }),
    }),
  );
  assert.equal(huge.status, 413);
});
