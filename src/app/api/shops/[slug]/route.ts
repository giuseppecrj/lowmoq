import { shops } from "@/data/shops";
import { API_CORS, publicShop } from "@/lib/shops-api";

export const runtime = "nodejs";

type Params = { slug: string };

export function OPTIONS() {
  return new Response(null, { status: 204, headers: API_CORS });
}

export async function GET(_req: Request, { params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const shop = shops.find((item) => item.id === slug);
  if (!shop) {
    return Response.json({ error: "Shop not found." }, { status: 404, headers: API_CORS });
  }
  return Response.json({ source: "https://lowmoq.org", shop: publicShop(shop) }, { headers: API_CORS });
}
