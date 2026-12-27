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

  const get = mcpGet(new Request("https://lowmoq.org/api/mcp"));
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("Allow"), "POST, OPTIONS");
  assert.equal(get.headers.get("Access-Control-Allow-Origin"), "*");
});

test("MCP GET redirects browsers and keeps 405 for API Accept headers", () => {
  const html = mcpGet(
    new Request("https://lowmoq.org/api/mcp", {
      headers: { accept: "text/html,application/xhtml+xml" },
    }),
  );
  assert.equal(html.status, 307);
  assert.equal(html.headers.get("Location"), "/agents");
  assert.equal(html.headers.get("Access-Control-Allow-Origin"), "*");

  for (const accept of ["application/json", "text/event-stream", "application/json, text/event-stream", ""]) {
    const response = mcpGet(
      new Request("https://lowmoq.org/api/mcp", {
        headers: accept ? { accept } : {},
      }),
    );
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("Allow"), "POST, OPTIONS");
    assert.equal(response.headers.get("Access-Control-Allow-Methods"), "POST, OPTIONS");
  }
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

test("MCP tools/list exposes search_shops, get_shop, draft_rfq, and check_rfq", async () => {
  const response = await rpc({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  assert.equal(response.status, 200);
  const payload = (await response.json()) as {
    result: { tools: { name: string; inputSchema: { properties: { quantity?: { oneOf?: unknown[] } } } }[] };
  };
  assert.deepEqual(
    payload.result.tools.map((tool) => tool.name),
    ["search_shops", "get_shop", "draft_rfq", "check_rfq"],
  );
  const draft = payload.result.tools.find((tool) => tool.name === "draft_rfq");
  assert.ok(draft?.inputSchema.properties.quantity?.oneOf);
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
      mcpUrl: string | null;
      hasMcp: boolean;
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

  const mcpSearch = await rpc({
    jsonrpc: "2.0",
    id: 18,
    method: "tools/call",
    params: { name: "search_shops", arguments: { hasMcp: true, dfmCheck: "instant-automated", limit: 50 } },
  });
  const mcpSearchPayload = (await mcpSearch.json()) as { result: { content: { text: string }[] } };
  const mcpBody = JSON.parse(mcpSearchPayload.result.content[0]?.text ?? "{}") as {
    shops: { slug: string; mcpUrl: string | null; hasMcp: boolean; dfmCheck: string | null }[];
  };
  assert.ok(mcpBody.shops.length >= 1);
  assert.ok(mcpBody.shops.every((shop) => shop.hasMcp && shop.mcpUrl && shop.dfmCheck === "instant-automated"));
  assert.ok(mcpBody.shops.some((shop) => shop.slug === "osh-cut"));
  assert.equal(mcpBody.shops.some((shop) => shop.slug === "front-panel-express"), false);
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
    mcpUrl: string | null;
    hasMcp: boolean;
    dfmCheck: string | null;
  };
  assert.equal(shop.slug, "partsbadger");
  assert.equal(shop.url, "https://lowmoq.org/shop/partsbadger");
  assert.match(shop.websiteUrl, /utm_medium=agent/);
  assert.equal(shop.rfqEmail, "sales@parts-badger.com");
  assert.deepEqual(shop.acceptedFormats, []);
  assert.equal(shop.quoteMethod, "instant-quote");
  assert.equal(shop.hasMcp, false);
  assert.equal(shop.mcpUrl, null);

  const osh = await rpc({
    jsonrpc: "2.0",
    id: 19,
    method: "tools/call",
    params: { name: "get_shop", arguments: { slug: "osh-cut" } },
  });
  const oshPayload = (await osh.json()) as { result: { content: { text: string }[] } };
  const oshShop = JSON.parse(oshPayload.result.content[0]?.text ?? "{}") as {
    mcpUrl: string | null;
    mcpAuth: string | null;
    agentOrdering: string | null;
    dfmCheck: string | null;
    hasMcp: boolean;
  };
  assert.equal(oshShop.mcpUrl, "https://app.oshcut.com/api/mcp");
  assert.equal(oshShop.mcpAuth, "keyless");
  assert.equal(oshShop.agentOrdering, "cart-link");
  assert.equal(oshShop.dfmCheck, "instant-automated");
  assert.equal(oshShop.hasMcp, true);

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

test("MCP draft_rfq accepts a numeric quantity and rejects invalid numbers", async () => {
  const numeric = await rpc({
    jsonrpc: "2.0",
    id: 12,
    method: "tools/call",
    params: {
      name: "draft_rfq",
      arguments: { slug: "meer-precision", process: "cnc-machining", quantity: 10, material: "6061-T6" },
    },
  });
  const numericPayload = (await numeric.json()) as { result: { content: { text: string }[] } };
  const draft = JSON.parse(numericPayload.result.content[0]?.text ?? "{}") as { body: string; subject: string };
  assert.match(draft.body, /Quantity: 10/);
  assert.match(draft.subject, /10 pcs/);

  for (const quantity of [0, -4, true, { n: 10 }]) {
    const bad = await rpc({
      jsonrpc: "2.0",
      id: 13,
      method: "tools/call",
      params: { name: "draft_rfq", arguments: { slug: "meer-precision", quantity } },
    });
    const badPayload = (await bad.json()) as { error: { code: number; message: string } };
    assert.equal(badPayload.error.code, -32602);
    assert.match(badPayload.error.message, /quantity must be a positive finite number or a string/);
  }
});

test("MCP check_rfq pre-flights an RFQ over JSON-RPC", async () => {
  const ready = await rpc({
    jsonrpc: "2.0",
    id: 14,
    method: "tools/call",
    params: {
      name: "check_rfq",
      arguments: {
        process: "cnc-machining",
        files: ["housing.step"],
        material: "6061-T6 aluminum",
        quantity: 25,
        finish: "as-machined",
        needBy: "2027-01-15",
        tolerance: "ISO 2768-m",
        slug: "sendcutsend",
      },
    },
  });
  const readyPayload = (await ready.json()) as { result: { content: { text: string }[]; isError?: boolean } };
  assert.equal(readyPayload.result.isError, undefined);
  const readyBody = JSON.parse(readyPayload.result.content[0]?.text ?? "{}") as {
    status: string;
    blockers: string[];
    shopCheck?: { found: boolean; unmatchedFiles: string[] };
  };
  assert.equal(readyBody.status, "ready");
  assert.deepEqual(readyBody.blockers, []);
  assert.equal(readyBody.shopCheck?.found, true);
  assert.deepEqual(readyBody.shopCheck?.unmatchedFiles, []);

  const bounce = await rpc({
    jsonrpc: "2.0",
    id: 15,
    method: "tools/call",
    params: {
      name: "check_rfq",
      arguments: {
        process: "injection-molding",
        files: ["part.stl"],
        material: "plastic",
        quantity: "5",
        needBy: "rush",
      },
    },
  });
  const bouncePayload = (await bounce.json()) as { result: { content: { text: string }[] } };
  const bounceBody = JSON.parse(bouncePayload.result.content[0]?.text ?? "{}") as {
    status: string;
    blockers: string[];
  };
  assert.equal(bounceBody.status, "will_likely_bounce");
  assert.ok(bounceBody.blockers.length >= 2);

  const empty = await rpc({
    jsonrpc: "2.0",
    id: 16,
    method: "tools/call",
    params: { name: "check_rfq", arguments: {} },
  });
  const emptyPayload = (await empty.json()) as { error: { code: number; message: string } };
  assert.equal(emptyPayload.error.code, -32602);
  assert.match(emptyPayload.error.message, /process or at least one RFQ field/);

  const badFiles = await rpc({
    jsonrpc: "2.0",
    id: 17,
    method: "tools/call",
    params: { name: "check_rfq", arguments: { process: "cnc-machining", files: "housing.step" } },
  });
  const badFilesPayload = (await badFiles.json()) as { error: { code: number } };
  assert.equal(badFilesPayload.error.code, -32602);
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
