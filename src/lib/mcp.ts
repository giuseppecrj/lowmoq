import { shops } from "@/data/shops";
import { SITE_ORIGIN, type Shop } from "./catalog";
import { checkRfq, coerceQuantity, hasMeaningfulRfqField, type RfqCheckInput } from "./rfq-check";
import { buildRfqEmail } from "./rfq-email";
import { shopPath } from "./site";
import { filterPublicShops, publicShop, type ShopQuery } from "./shops-api";

const PROTOCOL = "2025-03-26";
const SUPPORTED = new Set(["2024-11-05", "2025-03-26", "2025-06-18"]);
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export const MCP_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
};

type JsonRpcId = string | number | null;

type JsonRpcMessage = {
  jsonrpc?: unknown;
  id?: unknown;
  method?: unknown;
  params?: unknown;
};

type ToolResult = {
  content: { type: "text"; text: string }[];
  isError?: boolean;
};

const TOOLS = [
  {
    name: "search_shops",
    description:
      "Search verified US small-batch manufacturers. maxMoq keeps shops whose published minimum is at or below that number. Unpublished minimums drop out of that filter.",
    inputSchema: {
      type: "object",
      properties: {
        process: { type: "string", description: "Process id, for example cnc-machining." },
        state: { type: "string", description: "Two-letter US state code." },
        maxMoq: { type: "integer", minimum: 1, description: "Maximum published piece minimum." },
        cert: { type: "string", description: "Certification claimed on the shop site, for example AS9100." },
        directOnly: { type: "boolean", description: "When true, keep floor shops and drop networks." },
        q: { type: "string", description: "Free-text match against name, place, materials, and notes." },
        hasMcp: { type: "boolean", description: "When true, keep shops with a verified live MCP URL." },
        dfmCheck: {
          type: "string",
          description: "DFM check status: instant-automated, cad-plugin, pre-cut-human, or unknown.",
        },
        limit: { type: "integer", minimum: 1, maximum: MAX_LIMIT, default: DEFAULT_LIMIT },
      },
    },
  },
  {
    name: "get_shop",
    description: "Return one verified shop by slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Shop slug, for example partsbadger." },
      },
      required: ["slug"],
    },
  },
  {
    name: "draft_rfq",
    description:
      "Draft a machinist-ready RFQ email for one shop. Returns the verified rfqEmail when the catalog has one, plus subject, body, and a mailto URL.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Shop slug, for example meer-precision." },
        process: { type: "string", description: "Process id or label, for example cnc-machining." },
        quantity: {
          description: 'Piece quantity as a string ("10", "10 / 50") or a positive number (10).',
          oneOf: [{ type: "string" }, { type: "number", exclusiveMinimum: 0 }],
        },
        material: { type: "string", description: "Material and finish." },
        targetDate: { type: "string", description: "Target ship date." },
        notes: { type: "string", description: "Extra notes for the shop." },
      },
      required: ["slug"],
    },
  },
  {
    name: "check_rfq",
    description:
      "Pre-flight an RFQ before sending it to a US shop. Read-only. Flags mesh-only files, missing drawings, vague materials, ASAP dates, missing quantity, and shop file-format mismatches.",
    inputSchema: {
      type: "object",
      properties: {
        process: {
          type: "string",
          description: "Process id, for example cnc-machining, sheet-metal, 3d-printing, injection-molding.",
        },
        files: {
          type: "array",
          items: { type: "string" },
          description: 'Filenames or extensions, for example ["housing.step", "housing.pdf"].',
        },
        material: { type: "string", description: 'Alloy or grade, for example "6061-T6 aluminum".' },
        tolerance: { type: "string", description: 'Tolerance, for example "±0.005 in" or "ISO 2768-m".' },
        quantity: {
          description: 'Piece quantity as a string ("10", "1 / 10 / 50") or a positive number.',
          oneOf: [{ type: "string" }, { type: "number", exclusiveMinimum: 0 }],
        },
        finish: { type: "string", description: 'Finish, for example "as-machined" or "clear anodize".' },
        needBy: { type: "string", description: 'Target date, for example "2027-01-15".' },
        hasThreadsOrCriticalDims: {
          type: "boolean",
          description: "True when the part has threads, GD&T, or other critical datums.",
        },
        slug: { type: "string", description: "Optional catalog shop slug." },
      },
    },
  },
] as const;

function rpcResult(id: JsonRpcId, result: unknown) {
  return { jsonrpc: "2.0" as const, id, result };
}

function rpcError(id: JsonRpcId, code: number, message: string) {
  return { jsonrpc: "2.0" as const, id, error: { code, message } };
}

function asId(value: unknown): JsonRpcId {
  if (typeof value === "string" || typeof value === "number") return value;
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function searchHit(shop: Shop) {
  const row = publicShop(shop);
  return {
    slug: row.slug,
    name: row.name,
    city: row.city,
    state: row.state,
    kind: row.kind,
    processes: row.processes,
    publishedMoq: row.publishedMoq,
    moqBasis: shop.moqBasis,
    typicalLeadTime: row.typicalLeadTime,
    websiteUrl: row.websiteUrl,
    url: `${SITE_ORIGIN}${shopPath(shop.id)}`,
    rfqEmail: row.rfqEmail,
    acceptedFormats: row.acceptedFormats,
    quoteMethod: row.quoteMethod,
    mcpUrl: row.mcpUrl,
    mcpDocsUrl: row.mcpDocsUrl,
    mcpAuth: row.mcpAuth,
    agentQuoting: row.agentQuoting,
    agentOrdering: row.agentOrdering,
    orderTracking: row.orderTracking,
    llmsTxtUrl: row.llmsTxtUrl,
    dfmCheck: row.dfmCheck,
    agentNote: row.agentNote,
    hasMcp: row.hasMcp,
  };
}

function shopRecord(shop: Shop) {
  return {
    ...publicShop(shop),
    moqBasis: shop.moqBasis,
    url: `${SITE_ORIGIN}${shopPath(shop.id)}`,
  };
}

function textResult(value: unknown, isError = false): ToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(value) }],
    ...(isError ? { isError: true } : {}),
  };
}

function readLimit(value: unknown): number | { error: string } {
  if (value == null) return DEFAULT_LIMIT;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    return { error: "limit must be an integer from 1 to 50." };
  }
  return Math.min(value, MAX_LIMIT);
}

function toQuery(args: Record<string, unknown>): ShopQuery | { error: string } {
  const query: ShopQuery = {};
  if (args.process != null) {
    if (typeof args.process !== "string") return { error: "process must be a string." };
    query.process = args.process;
  }
  if (args.state != null) {
    if (typeof args.state !== "string") return { error: "state must be a string." };
    query.state = args.state;
  }
  if (args.cert != null) {
    if (typeof args.cert !== "string") return { error: "cert must be a string." };
    query.cert = args.cert;
  }
  if (args.q != null) {
    if (typeof args.q !== "string") return { error: "q must be a string." };
    query.q = args.q;
  }
  if (args.maxMoq != null) {
    if (typeof args.maxMoq !== "number" || !Number.isInteger(args.maxMoq) || args.maxMoq < 1) {
      return { error: "maxMoq must be an integer of 1 or more." };
    }
    query.maxMoq = String(args.maxMoq);
  }
  if (args.directOnly != null) {
    if (typeof args.directOnly !== "boolean") return { error: "directOnly must be a boolean." };
    query.directOnly = args.directOnly ? "true" : "false";
  }
  if (args.hasMcp != null) {
    if (typeof args.hasMcp !== "boolean") return { error: "hasMcp must be a boolean." };
    query.hasMcp = args.hasMcp ? "true" : "false";
  }
  if (args.dfmCheck != null) {
    if (typeof args.dfmCheck !== "string") return { error: "dfmCheck must be a string." };
    query.dfmCheck = args.dfmCheck;
  }
  return query;
}

function callSearch(args: Record<string, unknown>): ToolResult | { error: string } {
  const query = toQuery(args);
  if ("error" in query) return query;
  const limit = readLimit(args.limit);
  if (typeof limit !== "number") return limit;
  const rows = filterPublicShops(query)
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
    .slice(0, limit)
    .map(searchHit);
  return textResult({ count: rows.length, shops: rows });
}

function callGet(args: Record<string, unknown>): ToolResult | { error: string } {
  const slug = typeof args.slug === "string" ? args.slug.trim() : "";
  if (!slug) return { error: "slug is required." };
  const shop = shops.find((item) => item.id === slug);
  if (!shop) return textResult({ error: "Shop not found." }, true);
  return textResult(shopRecord(shop));
}

function optionalText(args: Record<string, unknown>, key: string): string | { error: string } | undefined {
  if (args[key] == null) return undefined;
  if (typeof args[key] !== "string") return { error: `${key} must be a string.` };
  return args[key];
}

function optionalQuantity(args: Record<string, unknown>): string | { error: string } | undefined {
  return coerceQuantity(args.quantity);
}

function optionalFiles(args: Record<string, unknown>): string[] | { error: string } | undefined {
  if (args.files == null) return undefined;
  if (!Array.isArray(args.files) || args.files.some((item) => typeof item !== "string")) {
    return { error: "files must be an array of strings." };
  }
  return args.files;
}

function optionalBoolean(args: Record<string, unknown>, key: string): boolean | { error: string } | undefined {
  if (args[key] == null) return undefined;
  if (typeof args[key] !== "boolean") return { error: `${key} must be a boolean.` };
  return args[key];
}

function callDraft(args: Record<string, unknown>): ToolResult | { error: string } {
  const slug = typeof args.slug === "string" ? args.slug.trim() : "";
  if (!slug) return { error: "slug is required." };
  const shop = shops.find((item) => item.id === slug);
  if (!shop) return textResult({ error: "Shop not found." }, true);
  const process = optionalText(args, "process");
  const quantity = optionalQuantity(args);
  const material = optionalText(args, "material");
  const targetDate = optionalText(args, "targetDate");
  const notes = optionalText(args, "notes");
  for (const value of [process, quantity, material, targetDate, notes]) {
    if (value && typeof value === "object" && "error" in value) return value;
  }
  const draft = buildRfqEmail(shop, {
    process: typeof process === "string" ? process : undefined,
    quantity: typeof quantity === "string" ? quantity : undefined,
    material: typeof material === "string" ? material : undefined,
    targetDate: typeof targetDate === "string" ? targetDate : undefined,
    notes: typeof notes === "string" ? notes : undefined,
  });
  return textResult({
    slug: shop.id,
    shopName: shop.name,
    rfqEmail: shop.rfqEmail ?? null,
    quoteMethod: shop.quoteMethod ?? null,
    acceptedFormats: shop.acceptedFormats ?? [],
    subject: draft.subject,
    body: draft.body,
    mailtoUrl: draft.mailtoUrl || null,
    websiteUrl: shop.websiteUrl,
  });
}

function callCheck(args: Record<string, unknown>): ToolResult | { error: string } {
  const process = optionalText(args, "process");
  const files = optionalFiles(args);
  const material = optionalText(args, "material");
  const tolerance = optionalText(args, "tolerance");
  const quantity = optionalQuantity(args);
  const finish = optionalText(args, "finish");
  const needBy = optionalText(args, "needBy");
  const hasThreadsOrCriticalDims = optionalBoolean(args, "hasThreadsOrCriticalDims");
  const slug = optionalText(args, "slug");
  for (const value of [process, files, material, tolerance, quantity, finish, needBy, hasThreadsOrCriticalDims, slug]) {
    if (value && typeof value === "object" && !Array.isArray(value) && "error" in value) return value;
  }
  const input: RfqCheckInput = {
    process: typeof process === "string" ? process : undefined,
    files: Array.isArray(files) ? files : undefined,
    material: typeof material === "string" ? material : undefined,
    tolerance: typeof tolerance === "string" ? tolerance : undefined,
    quantity: typeof quantity === "string" ? quantity : undefined,
    finish: typeof finish === "string" ? finish : undefined,
    needBy: typeof needBy === "string" ? needBy : undefined,
    hasThreadsOrCriticalDims: typeof hasThreadsOrCriticalDims === "boolean" ? hasThreadsOrCriticalDims : undefined,
    slug: typeof slug === "string" ? slug : undefined,
  };
  if (!hasMeaningfulRfqField(input)) {
    return { error: "check_rfq needs a process or at least one RFQ field." };
  }
  return textResult(checkRfq(input));
}

function initialize(id: JsonRpcId, params: unknown) {
  const requested = isRecord(params) && typeof params.protocolVersion === "string" ? params.protocolVersion : PROTOCOL;
  const protocolVersion = SUPPORTED.has(requested) ? requested : PROTOCOL;
  return rpcResult(id, {
    protocolVersion,
    capabilities: { tools: {} },
    serverInfo: { name: "lowmoq", version: "1.0.0" },
    instructions: "Read-only catalog of verified US small-batch manufacturers. publishedMoq is null when the shop did not print a piece floor.",
  });
}

function toolsCall(id: JsonRpcId, params: unknown) {
  if (!isRecord(params) || typeof params.name !== "string") {
    return rpcError(id, -32602, "tools/call requires a tool name.");
  }
  const args = params.arguments == null ? {} : params.arguments;
  if (!isRecord(args)) return rpcError(id, -32602, "arguments must be an object.");
  if (params.name === "search_shops") {
    const result = callSearch(args);
    if ("error" in result && !("content" in result)) return rpcError(id, -32602, result.error);
    return rpcResult(id, result);
  }
  if (params.name === "get_shop") {
    const result = callGet(args);
    if ("error" in result && !("content" in result)) return rpcError(id, -32602, result.error);
    return rpcResult(id, result);
  }
  if (params.name === "draft_rfq") {
    const result = callDraft(args);
    if ("error" in result && !("content" in result)) return rpcError(id, -32602, result.error);
    return rpcResult(id, result);
  }
  if (params.name === "check_rfq") {
    const result = callCheck(args);
    if ("error" in result && !("content" in result)) return rpcError(id, -32602, result.error);
    return rpcResult(id, result);
  }
  return rpcError(id, -32602, `Unknown tool: ${params.name}`);
}

function dispatch(message: JsonRpcMessage): { notification: boolean; body?: unknown } {
  if (message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return { notification: false, body: rpcError(asId(message.id), -32600, "Invalid Request") };
  }
  const notification = message.id === undefined;
  const id = asId(message.id);
  if (message.method === "notifications/initialized" || message.method.startsWith("notifications/")) {
    return { notification: true };
  }
  if (notification) return { notification: true };
  if (message.method === "initialize") return { notification: false, body: initialize(id, message.params) };
  if (message.method === "ping") return { notification: false, body: rpcResult(id, {}) };
  if (message.method === "tools/list") return { notification: false, body: rpcResult(id, { tools: TOOLS }) };
  if (message.method === "tools/call") return { notification: false, body: toolsCall(id, message.params) };
  return { notification: false, body: rpcError(id, -32601, "Method not found") };
}

export function handleMcpBody(raw: string): { status: number; body: unknown | null; sessionId?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { status: 400, body: rpcError(null, -32700, "Parse error") };
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return { status: 400, body: rpcError(null, -32600, "Invalid Request") };
    const replies: unknown[] = [];
    let sawRequest = false;
    for (const item of parsed) {
      if (!isRecord(item)) {
        replies.push(rpcError(null, -32600, "Invalid Request"));
        sawRequest = true;
        continue;
      }
      const outcome = dispatch(item);
      if (!outcome.notification && outcome.body !== undefined) {
        sawRequest = true;
        replies.push(outcome.body);
      }
    }
    if (!sawRequest) return { status: 202, body: null };
    return { status: 200, body: replies };
  }

  if (!isRecord(parsed)) return { status: 400, body: rpcError(null, -32600, "Invalid Request") };
  const outcome = dispatch(parsed);
  if (outcome.notification) return { status: 202, body: null };
  const sessionId = parsed.method === "initialize" ? crypto.randomUUID() : undefined;
  return { status: 200, body: outcome.body, sessionId };
}
