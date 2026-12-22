import { fieldNotes } from "@/data/field-notes";
import { shops } from "@/data/shops";

const SHOP_IDS = new Set(shops.map((shop) => shop.id));
const NOTE_SLUGS = new Set(fieldNotes.map((note) => note.slug));
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function decodePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname.replace(/%26/gi, "&");
  }
}

function knownSlug(kind: "shop" | "notes" | "blog", slug: string): boolean {
  if (!SLUG.test(slug)) return false;
  return kind === "shop" ? SHOP_IDS.has(slug) : NOTE_SLUGS.has(slug);
}

function appendGluedParams(params: URLSearchParams, glued: string): void {
  for (const part of glued.split("&")) {
    if (!part) continue;
    const eq = part.indexOf("=");
    if (eq === -1) params.append(part, "");
    else params.append(part.slice(0, eq), part.slice(eq + 1));
  }
}

export function canonicalMalformedPath(pathname: string, search = ""): string | null {
  const path = decodePath(pathname).replace(/%26/gi, "&");
  const match = path.match(/^\/(shop|notes|blog)\/([^/?#]+)$/);
  if (!match) return null;
  const kind = match[1] as "shop" | "notes" | "blog";
  const segment = match[2];
  const amp = segment.indexOf("&");
  if (amp <= 0) return null;
  const slug = segment.slice(0, amp);
  if (!knownSlug(kind, slug)) return null;

  const params = new URLSearchParams();
  appendGluedParams(params, segment.slice(amp + 1));
  const existing = search.startsWith("?") ? search.slice(1) : search;
  if (existing) {
    new URLSearchParams(existing).forEach((value, key) => {
      if (!params.has(key)) params.append(key, value);
    });
  }
  const query = params.toString();
  return query ? `/${kind}/${slug}?${query}` : `/${kind}/${slug}`;
}
