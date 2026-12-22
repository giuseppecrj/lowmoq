import assert from "node:assert/strict";
import test from "node:test";
import { GET as mcpGet, OPTIONS as mcpOptions, POST as mcpPost } from "../src/app/api/mcp/route";
import { GET as shopList } from "../src/app/api/shops/route";

function rpc(body: unknown) {
  return mcpPost(
    new Request("https://lowmoq.org/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

test("MCP OPTIONS and CORS headers", async () => {
  const options = mcpOptions();
  assert.equal(options.status, 204);
  assert.equal(options.headers.get("Access-Control-Allow-Origin"), "*");
  assert.equal(options.headers.get("Access-Control-Allow-Methods"), "POST, OPTIONS");
  assert.equal(options.headers.get("Access-Control-Allow-Headers"), "Content-Type, Accept, Mcp-Session-Id");

  const get = mcpGet();
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("Access-Control-Allow-Origin"), "*");
});

test("MCP initialize, ping, and initialized notification", async () => {
  const initialized = await rpc({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "0" } },
  });
  assert.equal(initialized.status, 200);
  assert.equal(initialized.headers.get("Access-Control-Allow-Origin"), "*");
  assert.ok(initialized.headers.get("Mcp-Session-Id"));
  const payload = (await initialized.json()) as {
    result: { protocolVersion: string; capabilities: { tools: object }; serverInfo: { name: string } };
  };
  assert.equal(payload.result.protocolVersion, "2025-03-26");
  assert.equal(payload.result.serverInfo.name, "lowmoq");
  assert.ok(payload.result.capabilities.tools);

  const ping = await rpc({ jsonrpc: "2.0", id: 2, method: "ping" });
  assert.equal(ping.status, 200);
  assert.deepEqual(await ping.json(), { jsonrpc: "2.0", id: 2, result: {} });

  const note = await rpc({ jsonrpc: "2.0", method: "notifications/initialized" });
  assert.equal(note.status, 202);
  assert.equal(await note.text(), "");
});

test("MCP tools/list exposes search_shops, get_shop, and draft_rfq", async () => {
  const response = await rpc({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  assert.equal(response.status, 200);
  const payload = (await response.json()) as { result: { tools: { name: string }[] } };
  assert.deepEqual(
    payload.result.tools.map((tool) => tool.name),
    ["search_shops", "get_shop", "draft_rfq"],
  );
});

test("MCP search_shops reuses the public shop filter", async () => {
  const api = shopList(new Request("https://lowmoq.org/api/shops?process=cnc-machining&directOnly=true&maxMoq=1"));
  const apiPayload = (await api.json()) as { shops: { slug: string }[] };

  const response = await rpc({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: {
      name: "search_shops",
      arguments: { process: "cnc-machining", directOnly: true, maxMoq: 1, limit: 50 },
    },
  });
  assert.equal(response.status, 200);
  const payload = (await response.json()) as { result: { content: { text: string }[] } };
  const body = JSON.parse(payload.result.content[0]?.text ?? "{}") as {
    count: number;
    shops: {
      slug: string;
      kind: string;
      publishedMoq: number | null;
      moqBasis: string;
      websiteUrl: string;
      url: string;
      rfqEmail: string | null;
      acceptedFormats: string[];
      quoteMethod: string | null;
    }[];
  };
  assert.ok(body.count >= 1);
  assert.deepEqual(
    body.shops.map((shop) => shop.slug).sort(),
    apiPayload.shops.map((shop) => shop.slug).sort(),
  );
  assert.ok(body.shops.every((shop) => shop.kind === "floor" && shop.publishedMoq !== null && shop.publishedMoq <= 1));
  const badger = body.shops.find((shop) => shop.slug === "partsbadger");
  assert.ok(badger);
  assert.equal(badger.moqBasis, "published");
  assert.match(badger.websiteUrl, /utm_source=lowmoq/);
  assert.match(badger.websiteUrl, /utm_medium=agent/);
  assert.equal(badger.url, "https://lowmoq.org/shop/partsbadger");
  assert.equal(badger.rfqEmail, "sales@parts-badger.com");
  assert.equal(badger.quoteMethod, "instant-quote");
});

test("MCP get_shop returns a record or a not-found error", async () => {
  const found = await rpc({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "get_shop", arguments: { slug: "partsbadger" } },
  });
  const foundPayload = (await found.json()) as { result: { content: { text: string }[]; isError?: boolean } };
  assert.equal(foundPayload.result.isError, undefined);
  const shop = JSON.parse(foundPayload.result.content[0]?.text ?? "{}") as {
    slug: string;
    url: string;
    websiteUrl: string;
    rfqEmail: string | null;
    acceptedFormats: string[];
    quoteMethod: string | null;
  };
  assert.equal(shop.slug, "partsbadger");
  assert.equal(shop.url, "https://lowmoq.org/shop/partsbadger");
  assert.match(shop.websiteUrl, /utm_medium=agent/);
  assert.equal(shop.rfqEmail, "sales@parts-badger.com");
  assert.deepEqual(shop.acceptedFormats, []);
  assert.equal(shop.quoteMethod, "instant-quote");

  const missing = await rpc({
    jsonrpc: "2.0",
    id: 6,
    method: "tools/call",
    params: { name: "get_shop", arguments: { slug: "no-such-shop" } },
  });
  const missingPayload = (await missing.json()) as { result: { isError?: boolean; content: { text: string }[] } };
  assert.equal(missingPayload.result.isError, true);
  assert.match(missingPayload.result.content[0]?.text ?? "", /Shop not found/);
});

test("MCP draft_rfq returns a mailto draft or a not-found error", async () => {
  const found = await rpc({
    jsonrpc: "2.0",
    id: 10,
    method: "tools/call",
    params: {
      name: "draft_rfq",
      arguments: { slug: "meer-precision", process: "cnc-machining", quantity: "12", material: "6061-T6" },
    },
  });
  const foundPayload = (await found.json()) as { result: { content: { text: string }[]; isError?: boolean } };
  assert.equal(foundPayload.result.isError, undefined);
  const draft = JSON.parse(foundPayload.result.content[0]?.text ?? "{}") as {
    slug: string;
    shopName: string;
    rfqEmail: string | null;
    quoteMethod: string | null;
    acceptedFormats: string[];
    subject: string;
    body: string;
    mailtoUrl: string | null;
    websiteUrl: string;
  };
  assert.equal(draft.slug, "meer-precision");
  assert.equal(draft.shopName, "Meer Precision");
  assert.equal(draft.rfqEmail, "info@meerprecision.com");
  assert.equal(draft.quoteMethod, "email-only");
  assert.deepEqual(draft.acceptedFormats, ["AI", "DWG", "DXF"]);
  assert.match(draft.subject, /Meer Precision/);
  assert.match(draft.body, /Quantity: 12/);
  assert.match(draft.body, /Material \/ finish: 6061-T6/);
  assert.match(draft.body, /Files attached: AI \/ DWG \/ DXF/);
  assert.match(draft.body, /Found via lowmoq.org/);
  assert.match(draft.mailtoUrl ?? "", /^mailto:info@meerprecision.com\?/);
  assert.equal(draft.websiteUrl, "https://meerprecision.com/");

  const missing = await rpc({
    jsonrpc: "2.0",
    id: 11,
    method: "tools/call",
    params: { name: "draft_rfq", arguments: { slug: "no-such-shop" } },
  });
  const missingPayload = (await missing.json()) as { result: { isError?: boolean; content: { text: string }[] } };
  assert.equal(missingPayload.result.isError, true);
  assert.match(missingPayload.result.content[0]?.text ?? "", /Shop not found/);
});

test("MCP rejects an unknown method and invalid params", async () => {
  const unknown = await rpc({ jsonrpc: "2.0", id: 7, method: "resources/list" });
  const unknownPayload = (await unknown.json()) as { error: { code: number } };
  assert.equal(unknownPayload.error.code, -32601);

  const badLimit = await rpc({
    jsonrpc: "2.0",
    id: 8,
    method: "tools/call",
    params: { name: "search_shops", arguments: { limit: 0 } },
  });
  const badLimitPayload = (await badLimit.json()) as { error: { code: number } };
  assert.equal(badLimitPayload.error.code, -32602);

  const badTool = await rpc({
    jsonrpc: "2.0",
    id: 9,
    method: "tools/call",
    params: { name: "drop_shop", arguments: {} },
  });
  const badToolPayload = (await badTool.json()) as { error: { code: number; message: string } };
  assert.equal(badToolPayload.error.code, -32602);
  assert.match(badToolPayload.error.message, /Unknown tool/);

  const parse = await mcpPost(
    new Request("https://lowmoq.org/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    }),
  );
  assert.equal(parse.status, 400);
  const parsePayload = (await parse.json()) as { error: { code: number } };
  assert.equal(parsePayload.error.code, -32700);
});
