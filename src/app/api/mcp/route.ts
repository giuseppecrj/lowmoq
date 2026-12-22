import { handleMcpBody, MCP_CORS } from "@/lib/mcp";

export const runtime = "nodejs";

export function OPTIONS() {
  return new Response(null, { status: 204, headers: MCP_CORS });
}

export function GET(req: Request) {
  const accept = req.headers.get("accept") ?? "";
  if (accept.toLowerCase().includes("text/html")) {
    return new Response(null, { status: 307, headers: { ...MCP_CORS, Location: "/agents" } });
  }
  return new Response(null, { status: 405, headers: { ...MCP_CORS, Allow: "POST, OPTIONS" } });
}

export async function POST(req: Request) {
  const raw = await req.text();
  const result = handleMcpBody(raw);
  const headers: Record<string, string> = { ...MCP_CORS };
  if (result.sessionId) headers["Mcp-Session-Id"] = result.sessionId;
  if (result.body == null) return new Response(null, { status: result.status, headers });
  headers["content-type"] = "application/json";
  return new Response(JSON.stringify(result.body), { status: result.status, headers });
}
