import { shops } from "@/data/shops";
import {
  SITE_ORIGIN,
  orderedProcesses,
  processMeta,
  publishedMoq,
  type ProcessId,
  type Shop,
} from "./catalog";
import { withUtm } from "./outbound";
import { shopPath } from "./site";

const CERT_PATTERNS: { id: string; pattern: RegExp }[] = [
  { id: "AS9100", pattern: /AS9100/i },
  { id: "ITAR", pattern: /\bITAR\b/i },
  { id: "ISO 9001", pattern: /ISO 9001/i },
  { id: "ISO 13485", pattern: /ISO 13485/i },
];

export function shopCerts(shop: Shop): string[] {
  return CERT_PATTERNS.filter((item) => item.pattern.test(shop.notes)).map((item) => item.id);
}

export type ShopQuery = {
  process?: string;
  state?: string;
  maxMoq?: string;
  cert?: string;
  directOnly?: string;
  q?: string;
  hasMcp?: string;
  dfmCheck?: string;
};

function flag(value: string | undefined): boolean | null {
  if (value == null || value === "") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return null;
}

export function publicShop(shop: Shop) {
  return {
    slug: shop.id,
    name: shop.name,
    city: shop.city,
    state: shop.state,
    kind: shop.kind,
    processes: orderedProcesses(shop.processes),
    processLabels: orderedProcesses(shop.processes).map((id) => processMeta(id).label),
    publishedMoq: publishedMoq(shop),
    moqPublished: shop.moqBasis === "published",
    acceptsOneOffPrototypes: shop.acceptsOneOffPrototypes,
    dfmSupport: shop.dfmSupport,
    typicalLeadTime: shop.typicalLeadTime,
    materials: shop.materials,
    tolerance: shop.tolerance ?? null,
    certs: shopCerts(shop),
    sweetSpot: shop.sweetSpot ?? null,
    lastVerified: shop.lastVerified,
    lowmoqUrl: `${SITE_ORIGIN}${shopPath(shop.id)}`,
    websiteUrl: withUtm(shop.websiteUrl, "agent"),
    rfqEmail: shop.rfqEmail ?? null,
    acceptedFormats: shop.acceptedFormats ?? [],
    quoteMethod: shop.quoteMethod ?? null,
    mcpUrl: shop.mcpUrl ?? null,
    mcpDocsUrl: shop.mcpDocsUrl ?? null,
    mcpAuth: shop.mcpAuth ?? null,
    agentQuoting: shop.agentQuoting ?? null,
    agentOrdering: shop.agentOrdering ?? null,
    orderTracking: shop.orderTracking ?? null,
    llmsTxtUrl: shop.llmsTxtUrl ?? null,
    dfmCheck: shop.dfmCheck ?? null,
    agentNote: shop.agentNote ?? null,
    hasMcp: Boolean(shop.mcpUrl),
  };
}

export function filterPublicShops(query: ShopQuery, list: Shop[] = shops): Shop[] {
  const process = query.process?.trim().toLowerCase() ?? "";
  const state = query.state?.trim().toUpperCase() ?? "";
  const cert = query.cert?.trim().toLowerCase() ?? "";
  const q = query.q?.trim().toLowerCase() ?? "";
  const direct = flag(query.directOnly);
  const hasMcp = flag(query.hasMcp);
  const dfmCheck = query.dfmCheck?.trim().toLowerCase() ?? "";
  const maxMoq = query.maxMoq?.trim() ? Number(query.maxMoq) : null;

  return list.filter((shop) => {
    if (process && !shop.processes.includes(process as ProcessId)) return false;
    if (state && shop.state !== state) return false;
    if (direct === true && shop.kind !== "floor") return false;
    if (direct === false && shop.kind !== "network") return false;
    if (hasMcp === true && !shop.mcpUrl) return false;
    if (hasMcp === false && shop.mcpUrl) return false;
    if (dfmCheck && shop.dfmCheck !== dfmCheck) return false;
    if (maxMoq != null) {
      if (!Number.isInteger(maxMoq) || maxMoq < 1) return false;
      const published = publishedMoq(shop);
      if (published == null || published > maxMoq) return false;
    }
    if (cert && !shopCerts(shop).some((item) => item.toLowerCase() === cert) && !shop.notes.toLowerCase().includes(cert)) {
      return false;
    }
    if (q) {
      const hay = `${shop.name} ${shop.city} ${shop.state} ${shop.materials.join(" ")} ${shop.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function catalogUpdatedAt(list: Shop[] = shops): string {
  return list.map((shop) => shop.lastVerified).sort().at(-1) ?? "";
}

export function shopsPayload(query: ShopQuery, list: Shop[] = shops) {
  const rows = filterPublicShops(query, list).sort((a, b) => a.name.localeCompare(b.name, "en"));
  return {
    count: rows.length,
    updatedAt: catalogUpdatedAt(list),
    source: SITE_ORIGIN,
    shops: rows.map(publicShop),
  };
}

export const API_CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
  "cache-control": "public, max-age=300",
};
