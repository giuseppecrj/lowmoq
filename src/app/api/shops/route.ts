import { API_CORS, shopsPayload, type ShopQuery } from "@/lib/shops-api";

export const runtime = "nodejs";

export function OPTIONS() {
  return new Response(null, { status: 204, headers: API_CORS });
}

export function GET(req: Request) {
  const url = new URL(req.url);
  const query: ShopQuery = {
    process: url.searchParams.get("process") ?? undefined,
    state: url.searchParams.get("state") ?? undefined,
    maxMoq: url.searchParams.get("maxMoq") ?? undefined,
    cert: url.searchParams.get("cert") ?? undefined,
    directOnly: url.searchParams.get("directOnly") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    hasMcp: url.searchParams.get("hasMcp") ?? undefined,
    dfmCheck: url.searchParams.get("dfmCheck") ?? undefined,
  };
  return Response.json(shopsPayload(query), { headers: API_CORS });
}
