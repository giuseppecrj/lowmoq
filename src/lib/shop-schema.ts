import {
  AGENT_ORDERING,
  AGENT_QUOTING,
  DFM_CHECKS,
  MCP_AUTHS,
  ORDER_TRACKING,
  PROCESSES,
  QUOTE_METHODS,
  REGIONS,
  type RegionId,
  type Shop,
} from "./catalog";

const PROCESS_IDS = new Set<string>(PROCESSES.map((item) => item.id));
const REGION_IDS = new Set<string>(REGIONS.map((item) => item.id));

const NORTHEAST = ["CT", "MA", "MD", "ME", "NH", "NJ", "PA", "RI", "VT"] as const;
const MIDWEST = ["IA", "IL", "IN", "KS", "MI", "MN", "MO", "ND", "NE", "OH", "SD", "WI"] as const;
const SOUTH = ["AL", "AR", "DC", "DE", "FL", "GA", "KY", "LA", "MS", "NC", "OK", "SC", "TN", "TX", "VA", "WV"] as const;
const WEST = ["AK", "AZ", "CA", "CO", "HI", "ID", "MT", "NM", "NV", "OR", "UT", "WA", "WY"] as const;

export const STATE_REGION: Record<string, Exclude<RegionId, "NYC">> = Object.fromEntries([
  ...NORTHEAST.map((state) => [state, "Northeast"]),
  ...MIDWEST.map((state) => [state, "Midwest"]),
  ...SOUTH.map((state) => [state, "South"]),
  ...WEST.map((state) => [state, "West"]),
]) as Record<string, Exclude<RegionId, "NYC">>;

const NYC_CITIES = new Set(["new york", "manhattan", "brooklyn", "queens", "bronx", "staten island"]);

const BANNED = [/satisfied customers/i, /trusted by/i, /★/, /google reviews/i, /\b\d(?:\.\d)?\s*\/\s*5\b/];

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CODE = /^\d{2,4}$/;
const EMAIL = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const QUOTE_METHOD_IDS = new Set<string>(QUOTE_METHODS.map((item) => item.id));
const MCP_AUTH_IDS = new Set<string>(MCP_AUTHS.map((item) => item.id));
const AGENT_QUOTING_IDS = new Set<string>(AGENT_QUOTING.map((item) => item.id));
const AGENT_ORDERING_IDS = new Set<string>(AGENT_ORDERING.map((item) => item.id));
const ORDER_TRACKING_IDS = new Set<string>(ORDER_TRACKING.map((item) => item.id));
const DFM_CHECK_IDS = new Set<string>(DFM_CHECKS.map((item) => item.id));

function isoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function httpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".");
  } catch {
    return false;
  }
}

function urlKey(value: string): string {
  const url = new URL(value);
  const path = url.pathname.replace(/\/$/, "");
  return `${url.hostname.toLowerCase()}${path}`;
}

function nycCity(city: string): boolean {
  return NYC_CITIES.has(city.trim().toLowerCase());
}

export function validateShops(shops: readonly Shop[]): string[] {
  const errors: string[] = [];
  const seenId = new Set<string>();
  const seenCode = new Set<string>();
  const seenUrl = new Set<string>();
  const maxYear = new Date().getUTCFullYear() + 1;

  if (shops.length < 1) errors.push("catalog is empty");

  for (const [index, shop] of shops.entries()) {
    const at = shop?.id ? shop.id : `#${index}`;
    const fail = (message: string) => errors.push(`${at}: ${message}`);

    if (!shop || typeof shop !== "object") {
      fail("missing record");
      continue;
    }
    if (!SLUG.test(shop.id)) fail("id must be a lowercase slug");
    if (seenId.has(shop.id)) fail("duplicate slug");
    seenId.add(shop.id);

    if (!CODE.test(shop.code)) fail("code must be 2–4 digits");
    if (seenCode.has(shop.code)) fail(`duplicate code ${shop.code}`);
    seenCode.add(shop.code);

    if (typeof shop.name !== "string" || shop.name.trim().length < 2 || shop.name.length > 120) fail("name length");
    if (typeof shop.city !== "string" || shop.city.length > 80) fail("city");
    else if (shop.city.trim().length === 0) {
      if (!/city (?:was )?not published|city not captured|city not found/i.test(shop.notes ?? "")) {
        fail("unpublished city must say so in notes");
      }
    } else if (shop.city.trim().length < 2) fail("city");

    if (typeof shop.state !== "string") fail("state");
    else if (shop.state === "") {
      if (shop.region !== "") fail("region");
      if (!/state (?:was )?not published|state not found/i.test(shop.notes ?? "")) {
        fail("unpublished state must say so in notes");
      }
    } else if (!(shop.state in STATE_REGION) && shop.state !== "NY") {
      fail(`state ${shop.state} is not a US postal code`);
    }

    if (shop.state === "") {
      /* region stays empty when the state was not published */
    } else if (!REGION_IDS.has(shop.region)) fail("region");
    else if (shop.region === "NYC") {
      if (shop.state !== "NY" || !nycCity(shop.city)) fail("NYC is the five boroughs");
    } else if (shop.state === "NY") {
      if (nycCity(shop.city) || shop.region !== "Northeast") fail("New York outside the boroughs is Northeast");
    } else if (STATE_REGION[shop.state] !== shop.region) {
      fail(`region ${shop.region} does not match ${shop.state}`);
    }

    if (shop.kind !== "floor" && shop.kind !== "network") fail("kind");
    if (!Array.isArray(shop.processes) || shop.processes.length < 1) fail("processes");
    else if (new Set(shop.processes).size !== shop.processes.length) fail("duplicate process");
    else if (shop.processes.some((id) => !PROCESS_IDS.has(id))) fail("unknown process");

    if (!Number.isInteger(shop.minMoq) || shop.minMoq < 1 || shop.minMoq > 100_000) fail("minMoq");
    if (shop.moqBasis !== "published" && shop.moqBasis !== "classified") fail("moqBasis");
    if (shop.moqBasis === "classified" && !/classified/i.test(shop.notes ?? "")) {
      fail("classified MOQ must say so in notes");
    }
    if (typeof shop.acceptsOneOffPrototypes !== "boolean") fail("acceptsOneOffPrototypes");
    if (typeof shop.dfmSupport !== "boolean") fail("dfmSupport");
    if (typeof shop.typicalLeadTime !== "string" || shop.typicalLeadTime.trim().length < 3 || shop.typicalLeadTime.length > 400) {
      fail("typicalLeadTime");
    }
    if (!Array.isArray(shop.materials) || shop.materials.length < 1 || shop.materials.some((item) => typeof item !== "string" || item.trim().length < 2)) {
      fail("materials");
    }
    if (typeof shop.notes !== "string" || shop.notes.trim().length < 40) fail("notes");
    if (shop.address !== undefined) {
      if (typeof shop.address !== "string") fail("address must include the state code");
      else if (!shop.state || !new RegExp(`(?:^|[^A-Za-z])${shop.state}(?:[^A-Za-z]|$)`).test(shop.address)) {
        fail("address must include the state code");
      }
    }
    if (!httpsUrl(shop.websiteUrl)) fail("websiteUrl");
    else {
      const key = urlKey(shop.websiteUrl);
      if (seenUrl.has(key)) fail("duplicate websiteUrl");
      seenUrl.add(key);
    }
    if (shop.sweetSpot !== undefined) {
      if (typeof shop.sweetSpot !== "string" || shop.sweetSpot.trim().length < 8 || shop.sweetSpot.length > 200) {
        fail("sweetSpot length");
      }
    }
    if (!isoDate(shop.lastVerified)) fail("lastVerified");
    else {
      const year = Number(shop.lastVerified.slice(0, 4));
      if (year < 2024 || year > maxYear) fail("lastVerified year");
    }
    if (shop.rfqEmail !== undefined) {
      if (typeof shop.rfqEmail !== "string" || !EMAIL.test(shop.rfqEmail) || shop.rfqEmail.length > 120) {
        fail("rfqEmail");
      }
    }
    if (shop.acceptedFormats !== undefined) {
      if (
        !Array.isArray(shop.acceptedFormats) ||
        shop.acceptedFormats.length < 1 ||
        shop.acceptedFormats.some((item) => typeof item !== "string" || item.trim().length < 1 || item !== item.trim())
      ) {
        fail("acceptedFormats");
      }
    }
    if (shop.quoteMethod !== undefined && !QUOTE_METHOD_IDS.has(shop.quoteMethod)) fail("quoteMethod");
    if (shop.mcpUrl !== undefined && !httpsUrl(shop.mcpUrl)) fail("mcpUrl");
    if (shop.mcpDocsUrl !== undefined && !httpsUrl(shop.mcpDocsUrl)) fail("mcpDocsUrl");
    if (shop.llmsTxtUrl !== undefined && !httpsUrl(shop.llmsTxtUrl)) fail("llmsTxtUrl");
    if (shop.mcpAuth !== undefined && !MCP_AUTH_IDS.has(shop.mcpAuth)) fail("mcpAuth");
    if (shop.agentQuoting !== undefined && !AGENT_QUOTING_IDS.has(shop.agentQuoting)) fail("agentQuoting");
    if (shop.agentOrdering !== undefined && !AGENT_ORDERING_IDS.has(shop.agentOrdering)) fail("agentOrdering");
    if (shop.orderTracking !== undefined && !ORDER_TRACKING_IDS.has(shop.orderTracking)) fail("orderTracking");
    if (shop.dfmCheck !== undefined && !DFM_CHECK_IDS.has(shop.dfmCheck)) fail("dfmCheck");
    if (shop.mcpUrl && shop.mcpAuth === "none") fail("verified MCP cannot use mcpAuth none");
    if (!shop.mcpUrl && shop.mcpAuth && shop.mcpAuth !== "none") fail("mcpAuth requires a verified mcpUrl");
    if (shop.agentNote !== undefined) {
      if (typeof shop.agentNote !== "string" || shop.agentNote.trim().length < 8 || shop.agentNote.length > 280) {
        fail("agentNote length");
      }
    }

    const blob = JSON.stringify({ ...shop, rfqEmail: undefined });
    if (blob.includes("@")) fail("email address in a shop record");
    for (const pattern of BANNED) {
      if (pattern.test(blob)) fail(`banned phrase ${pattern}`);
    }
  }

  return errors;
}
