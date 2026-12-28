import { SITE_ORIGIN } from "@/lib/catalog";
import { API_CORS } from "@/lib/shops-api";

const spec = {
  openapi: "3.1.0",
  info: {
    title: "LOWMOQ shop directory",
    version: "1.0.0",
    description:
      "Zero-auth read API for the LOWMOQ catalog of US small-batch and low-MOQ manufacturers. Published minimums are separate from unpublished minimums.",
  },
  servers: [{ url: SITE_ORIGIN }],
  paths: {
    "/api/shops": {
      get: {
        summary: "List verified shops",
        parameters: [
          { name: "process", in: "query", schema: { type: "string" } },
          { name: "state", in: "query", schema: { type: "string" } },
          { name: "maxMoq", in: "query", schema: { type: "integer", minimum: 1 } },
          { name: "cert", in: "query", schema: { type: "string" } },
          { name: "directOnly", in: "query", schema: { type: "boolean" } },
          { name: "q", in: "query", schema: { type: "string" } },
          { name: "hasMcp", in: "query", schema: { type: "boolean" }, description: "When true, keep shops with a verified live MCP URL." },
          {
            name: "dfmCheck",
            in: "query",
            schema: { type: "string", enum: ["instant-automated", "cad-plugin", "pre-cut-human", "unknown"] },
          },
        ],
        responses: {
          "200": {
            description: "Catalog matches",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ShopList" } } },
          },
        },
      },
    },
    "/api/shops/{slug}": {
      get: {
        summary: "Read one verified shop",
        parameters: [{ name: "slug", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "Shop record" },
          "404": { description: "Unknown slug" },
        },
      },
    },
    "/api/mcp": {
      post: {
        summary: "Read-only MCP (JSON-RPC 2.0)",
        description: "Streamable HTTP. Tools: search_shops, get_shop, draft_rfq, check_rfq. Same catalog filter as GET /api/shops, including hasMcp and dfmCheck. GET with Accept: text/html redirects to /agents.",
        responses: {
          "200": { description: "JSON-RPC result" },
          "202": { description: "Notification accepted" },
        },
      },
    },
  },
  components: {
    schemas: {
      ShopList: {
        type: "object",
        required: ["count", "updatedAt", "source", "shops"],
        properties: {
          count: { type: "integer" },
          updatedAt: { type: "string" },
          source: { type: "string" },
          shops: { type: "array", items: { $ref: "#/components/schemas/Shop" } },
        },
      },
      Shop: {
        type: "object",
        properties: {
          slug: { type: "string" },
          name: { type: "string" },
          rfqEmail: { type: ["string", "null"] },
          acceptedFormats: { type: "array", items: { type: "string" } },
          quoteMethod: { type: ["string", "null"] },
          websiteUrl: { type: "string" },
          mcpUrl: { type: ["string", "null"] },
          mcpDocsUrl: { type: ["string", "null"] },
          mcpAuth: { type: ["string", "null"] },
          agentQuoting: { type: ["string", "null"] },
          agentOrdering: { type: ["string", "null"] },
          orderTracking: { type: ["string", "null"] },
          llmsTxtUrl: { type: ["string", "null"] },
          dfmCheck: { type: ["string", "null"] },
          agentNote: { type: ["string", "null"] },
          hasMcp: { type: "boolean" },
        },
      },
    },
  },
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: API_CORS });
}

export function GET() {
  return Response.json(spec, { headers: API_CORS });
}
