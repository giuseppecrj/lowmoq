import assert from "node:assert/strict";
import test from "node:test";
import { BODY_LIMIT, clientAddress, clientHash, readBody } from "../src/lib/guard";

function request(headers: Record<string, string>): Request {
  return new Request("https://lowmoq.org/", { headers });
}

test("client address ignores a spoofed left-most forwarded header", () => {
  const spoofed = request({
    "cf-connecting-ip": "203.0.113.5",
    "x-real-ip": "198.51.100.9",
    "x-forwarded-for": "1.2.3.4, 10.0.0.8",
  });
  const alsoSpoofed = request({
    "cf-connecting-ip": "203.0.113.5",
    "x-forwarded-for": "8.8.8.8",
  });
  assert.equal(clientAddress(spoofed), "203.0.113.5");
  assert.equal(clientHash(spoofed), clientHash(alsoSpoofed));
  assert.notEqual(clientHash(spoofed), clientHash(request({ "x-forwarded-for": "1.2.3.4" })));
});

test("client address uses x-real-ip before the forwarded list", () => {
  const req = request({
    "x-real-ip": "198.51.100.9",
    "x-forwarded-for": "1.2.3.4, 10.0.0.8",
  });
  assert.equal(clientAddress(req), "198.51.100.9");
});

test("client address uses the rightmost forwarded address", () => {
  assert.equal(clientAddress(request({ "x-forwarded-for": "1.2.3.4, 10.0.0.8" })), "10.0.0.8");
  assert.equal(clientAddress(request({})), "unknown");
});

function write(body: BodyInit | null, headers: Record<string, string>, duplex = false): Request {
  const init: RequestInit & { duplex?: "half" } = {
    method: "POST",
    headers: { origin: "https://lowmoq.org", "content-type": "application/json", ...headers },
    body,
  };
  if (duplex) init.duplex = "half";
  return new Request("https://lowmoq.org/api/subscribe", init);
}

test("readBody refuses a declared length over 32KB without reading the stream", async () => {
  let read = false;
  const stream = new ReadableStream({
    pull(controller) {
      read = true;
      controller.enqueue(new Uint8Array([123, 125]));
      controller.close();
    },
  });
  const response = await readBody(write(stream, { "content-length": String(BODY_LIMIT + 1) }, true));
  assert.equal(response.ok, false);
  if (!response.ok) assert.equal(response.response.status, 413);
  assert.equal(read, false);
});

test("readBody aborts a stream once the byte cap is passed", async () => {
  const chunk = new Uint8Array(20 * 1024);
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(chunk);
      controller.enqueue(chunk);
      controller.close();
    },
  });
  const response = await readBody(write(stream, {}, true));
  assert.equal(response.ok, false);
  if (!response.ok) assert.equal(response.response.status, 413);
});

test("readBody accepts a small JSON body", async () => {
  const response = await readBody(write(JSON.stringify({ email: "a@example.com" }), {}));
  assert.equal(response.ok, true);
  if (response.ok) assert.deepEqual(response.value, { email: "a@example.com" });
});
