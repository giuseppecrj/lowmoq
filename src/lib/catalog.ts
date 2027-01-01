export const PROCESSES = [
  { id: "cnc-machining", label: "CNC machining", short: "CNC" },
  { id: "sheet-metal", label: "Sheet metal", short: "SHEET" },
  { id: "laser-cutting", label: "Laser cutting", short: "LASER" },
  { id: "laser-marking", label: "Laser marking", short: "MARK" },
  { id: "waterjet", label: "Waterjet", short: "WJET" },
  { id: "stamping", label: "Stamping", short: "STAMP" },
  { id: "photochemical", label: "Photochemical", short: "ETCH" },
  { id: "metal-fabrication", label: "Metal fabrication", short: "FAB" },
  { id: "injection-molding", label: "Injection molding", short: "INJ" },
  { id: "urethane-casting", label: "Urethane casting", short: "URETH" },
  { id: "silicone", label: "Silicone", short: "SIL" },
  { id: "thermoforming", label: "Thermoforming", short: "TFORM" },
  { id: "casting", label: "Casting", short: "CAST" },
  { id: "3d-printing", label: "3D printing", short: "3DP" },
  { id: "anodizing", label: "Anodizing & finishing", short: "ANO" },
  { id: "woodworking", label: "Woodworking", short: "WOOD" },
  { id: "ceramics", label: "Ceramics", short: "CER" },
  { id: "soft-goods", label: "Soft goods", short: "SEW" },
  { id: "pcb", label: "PCB", short: "PCB" },
] as const;

export type ProcessId = (typeof PROCESSES)[number]["id"];

export const PROCESS_GROUPS: { label: string; ids: ProcessId[] }[] = [
  { label: "Cutting", ids: ["laser-cutting", "waterjet", "photochemical"] },
  { label: "Forming", ids: ["sheet-metal", "stamping", "metal-fabrication", "thermoforming"] },
  { label: "Machining", ids: ["cnc-machining"] },
  { label: "Molding", ids: ["injection-molding", "urethane-casting", "silicone", "casting"] },
  { label: "Additive", ids: ["3d-printing"] },
  { label: "Electronics", ids: ["pcb"] },
  { label: "Finish & shop", ids: ["laser-marking", "anodizing", "woodworking", "ceramics", "soft-goods"] },
];

export const REGIONS = [
  { id: "NYC", label: "NYC Local", short: "NYC" },
  { id: "Northeast", label: "Northeast", short: "NE" },
  { id: "Midwest", label: "Midwest", short: "MW" },
  { id: "West", label: "West", short: "W" },
  { id: "South", label: "South", short: "S" },
] as const;

export const MOQ_TIERS = [
  { id: "1-10", label: "1–10", min: 1, max: 10 },
  { id: "11-50", label: "11–50", min: 11, max: 50 },
  { id: "50-plus", label: "51+", min: 51, max: 100000 },
] as const;

export const MATERIAL_FAMILIES = [
  { id: "metal", label: "Metal" },
  { id: "polymer", label: "Polymer" },
  { id: "elastomer", label: "Elastomer" },
  { id: "wood", label: "Wood" },
  { id: "ceramic", label: "Ceramic" },
  { id: "textile", label: "Textile" },
] as const;

export const LEAD_BANDS = [
  { id: "days", label: "Days" },
  { id: "weeks", label: "Weeks" },
  { id: "quoted", label: "Ask for lead time" },
] as const;

export const STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "District of Columbia",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

export type RegionId = (typeof REGIONS)[number]["id"];
export type MoqTierId = (typeof MOQ_TIERS)[number]["id"];
export type MaterialFamilyId = (typeof MATERIAL_FAMILIES)[number]["id"];
export type LeadBandId = (typeof LEAD_BANDS)[number]["id"];
export type MoqBasis = "published" | "classified";
export type ShopKind = "floor" | "network";
export type QuoteMethod = "email-only" | "email-and-form" | "web-form" | "instant-quote";
export type SortId = "moq" | "lead" | "az";
export type ViewId = "table" | "plate";
export type ProcessMode = "any" | "all";
export type McpAuth = "none" | "keyless" | "oauth" | "api-key";
export type AgentQuoting = "mcp" | "mcp-auth" | "web-only";
export type AgentOrdering = "mcp" | "mcp-auth" | "cart-link" | "checkout-link" | "web-only" | "email-only";
export type OrderTracking = "mcp" | "mcp-auth" | "web-only" | "email" | "none";
export type DfmCheck = "instant-automated" | "cad-plugin" | "pre-cut-human" | "unknown";

export const MCP_AUTHS: { id: McpAuth; label: string }[] = [
  { id: "none", label: "No MCP" },
  { id: "keyless", label: "Keyless" },
  { id: "oauth", label: "OAuth" },
  { id: "api-key", label: "API key" },
];

export const AGENT_QUOTING: { id: AgentQuoting; label: string }[] = [
  { id: "mcp", label: "MCP quote" },
  { id: "mcp-auth", label: "MCP quote after sign-in" },
  { id: "web-only", label: "Web quote only" },
];

export const AGENT_ORDERING: { id: AgentOrdering; label: string }[] = [
  { id: "mcp", label: "MCP order" },
  { id: "mcp-auth", label: "MCP order after sign-in" },
  { id: "cart-link", label: "Cart link" },
  { id: "checkout-link", label: "Checkout link" },
  { id: "web-only", label: "Web order only" },
  { id: "email-only", label: "Email only" },
];

export const ORDER_TRACKING: { id: OrderTracking; label: string }[] = [
  { id: "mcp", label: "MCP tracking" },
  { id: "mcp-auth", label: "MCP tracking after sign-in" },
  { id: "web-only", label: "Web tracking only" },
  { id: "email", label: "Tracking by email" },
  { id: "none", label: "No tracking tool" },
];

export const DFM_CHECKS: { id: DfmCheck; label: string }[] = [
  { id: "instant-automated", label: "Instant automated DFM" },
  { id: "cad-plugin", label: "CAD plugin DFM" },
  { id: "pre-cut-human", label: "Human check before cut" },
  { id: "unknown", label: "DFM check not verified" },
];

export type Shop = {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  placeDetail?: string;
  address?: string;
  region: RegionId | "";
  kind: ShopKind;
  processes: ProcessId[];
  minMoq: number;
  moqBasis: MoqBasis;
  acceptsOneOffPrototypes: boolean;
  dfmSupport: boolean;
  typicalLeadTime: string;
  materials: string[];
  tolerance?: string;
  notes: string;
  rfqExtra?: string[];
  websiteUrl: string;
  lastVerified: string;
  sweetSpot?: string;
  rfqEmail?: string;
  acceptedFormats?: string[];
  quoteMethod?: QuoteMethod;
  mcpUrl?: string;
  mcpDocsUrl?: string;
  mcpAuth?: McpAuth;
  agentQuoting?: AgentQuoting;
  agentOrdering?: AgentOrdering;
  orderTracking?: OrderTracking;
  llmsTxtUrl?: string;
  dfmCheck?: DfmCheck;
  agentNote?: string;
};

export const QUOTE_METHODS: { id: QuoteMethod; label: string }[] = [
  { id: "email-only", label: "Email only" },
  { id: "email-and-form", label: "Email or web form" },
  { id: "web-form", label: "Web quote form" },
  { id: "instant-quote", label: "Instant online quote" },
];

export function quoteMethodLabel(method: QuoteMethod): string {
  return QUOTE_METHODS.find((item) => item.id === method)?.label ?? method;
}

export const SITE_ORIGIN = "https://lowmoq.org";
export const SITE_NAME = "LOWMOQ";

const PROCESS_INDEX = new Map(PROCESSES.map((item) => [item.id, item]));
const REGION_INDEX = new Map(REGIONS.map((item) => [item.id, item]));

const MATERIAL_WORDS: Record<MaterialFamilyId, string[]> = {
  metal: ["aluminum", "aluminium", "steel", "stainless", "titanium", "brass", "copper", "nickel", "metal", "kovar", "molybdenum", "iron", "zinc", "magnesium", "cobalt", "inconel", "bronze"],
  polymer: ["plastic", "thermoplastic", "resin", "photopolymer", "nylon", "polymer", "acrylic", "abs", "polycarbonate", "fr-4", "fr4", "ultem", "peek", "acetal", "pom"],
  elastomer: ["urethane", "silicone", "elastomer", "rubber", "tpu", "lsr"],
  wood: ["wood", "veneer", "walnut", "oak", "maple", "cherry", "plywood", "mdf"],
  ceramic: ["ceramic", "terra cotta", "terracotta", "clay", "porcelain"],
  textile: ["leather", "denim", "cotton", "wool", "linen", "cashmere", "shearling", "fabric", "knit", "textile", "apparel"],
};

export function processMeta(id: ProcessId) {
  const meta = PROCESS_INDEX.get(id);
  if (!meta) throw new Error(`Unknown process ${id}`);
  return meta;
}

export function processFromSlug(slug: string): ProcessId | null {
  return PROCESS_INDEX.has(slug as ProcessId) ? (slug as ProcessId) : null;
}

export function regionMeta(id: RegionId) {
  const meta = REGION_INDEX.get(id);
  if (!meta) throw new Error(`Unknown region ${id}`);
  return meta;
}

export function orderedProcesses(ids: ProcessId[]): ProcessId[] {
  const have = new Set(ids);
  return PROCESSES.map((item) => item.id).filter((id) => have.has(id));
}

export function placeLine(shop: Shop): string {
  const line = [shop.placeDetail, shop.city, shop.state].filter(Boolean).join(", ");
  return line || "Location not published";
}

export function hasVerifiedMcp(shop: Shop): boolean {
  return Boolean(shop.mcpUrl);
}

export function mcpAuthLabel(auth: McpAuth): string {
  return MCP_AUTHS.find((item) => item.id === auth)?.label ?? auth;
}

export function agentQuotingLabel(value: AgentQuoting): string {
  return AGENT_QUOTING.find((item) => item.id === value)?.label ?? value;
}

export function agentOrderingLabel(value: AgentOrdering): string {
  return AGENT_ORDERING.find((item) => item.id === value)?.label ?? value;
}

export function orderTrackingLabel(value: OrderTracking): string {
  return ORDER_TRACKING.find((item) => item.id === value)?.label ?? value;
}

export function dfmCheckLabel(value: DfmCheck): string {
  return DFM_CHECKS.find((item) => item.id === value)?.label ?? value;
}

export function hasAgentReadiness(shop: Shop): boolean {
  return Boolean(
    shop.mcpUrl ||
      shop.mcpDocsUrl ||
      shop.mcpAuth ||
      shop.agentQuoting ||
      shop.agentOrdering ||
      shop.orderTracking ||
      shop.llmsTxtUrl ||
      shop.dfmCheck ||
      shop.agentNote,
  );
}

export function moqTier(minMoq: number): MoqTierId {
  if (minMoq <= 10) return "1-10";
  if (minMoq <= 50) return "11-50";
  return "50-plus";
}

export function moqTierMeta(id: MoqTierId) {
  const meta = MOQ_TIERS.find((item) => item.id === id);
  if (!meta) throw new Error(`Unknown MOQ tier ${id}`);
  return meta;
}

export function moqFromSlug(slug: string): MoqTierId | null {
  return MOQ_TIERS.some((item) => item.id === slug) ? (slug as MoqTierId) : null;
}

export function materialFamilies(shop: Shop): MaterialFamilyId[] {
  const hay = shop.materials.join(" ").toLowerCase();
  return MATERIAL_FAMILIES.map((item) => item.id).filter((id) => MATERIAL_WORDS[id].some((word) => hay.includes(word)));
}

export function leadBand(text: string): LeadBandId {
  const lower = text.toLowerCase();
  const quoteTurnaround = /(review|quote).{0,48}\bday/.test(lower);
  const productionQuoted = /(quoted|comes with the price|ship date)/.test(lower);
  if (quoteTurnaround && productionQuoted && !/\bweek/.test(lower)) return "quoted";
  const day = lower.search(/\bday/);
  const week = lower.search(/\bweek/);
  if (day < 0 && week < 0) return "quoted";
  if (week < 0) return "days";
  if (day < 0) return "weeks";
  return day < week ? "days" : "weeks";
}

export function leadFacts(text: string): { label: string; value: string }[] {
  const facts: { label: string; value: string }[] = [];
  const quote = text.match(/[^.]*\b(?:review|quote)[^.]*\./i);
  const tooling = text.match(/[^.]*\btool(?:ing)?\b[^.]*\./i);
  if (quote && /(day|hour)/i.test(quote[0])) facts.push({ label: "Quote turnaround", value: quote[0].trim() });
  if (tooling) facts.push({ label: "Tooling", value: tooling[0].trim() });
  const production = text
    .split(/(?<=\.)\s+/)
    .filter((sentence) => sentence && sentence !== quote?.[0] && sentence !== tooling?.[0])
    .join(" ")
    .trim();
  if (production) facts.push({ label: facts.length ? "Production lead time" : "Lead time", value: production });
  if (facts.length === 0) facts.push({ label: "Lead time", value: text });
  return facts;
}

export function stateName(code: string): string {
  return STATE_NAMES[code] ?? code;
}

export function stateFromSlug(slug: string): string | null {
  const code = slug.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  return STATE_NAMES[code] ? code : null;
}

export function moqLabel(shop: Shop): string {
  if (shop.moqBasis === "classified") return "Minimum order not published";
  return `Published minimum: ${shop.minMoq}`;
}

export function prototypeLabel(shop: Shop): string {
  return shop.acceptsOneOffPrototypes ? "Prototypes available" : "Prototypes not listed";
}

export function kindLabel(shop: Shop): string {
  return shop.kind === "network" ? "Manufacturing network" : "Manufacturer";
}

export function verifiedLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "Source checked";
  return `Source checked ${date.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`;
}

export function buyerSummary(notes: string, limit = 220): string {
  const sentences = notes
    .split(/(?<=\.)\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence && !/omitted|classified|this row|catalog floor|LOWMOQ/i.test(sentence));
  let text = "";
  for (const sentence of sentences) {
    const next = text ? `${text} ${sentence}` : sentence;
    if (next.length > limit && text) break;
    text = next;
  }
  return text || sentences[0] || notes;
}

export function publishedMoq(shop: Shop): number | null {
  return shop.moqBasis === "published" ? shop.minMoq : null;
}

function claimedCert(notes: string): string | null {
  if (/AS9100D/i.test(notes)) return "AS9100D";
  if (/AS9100/i.test(notes)) return "AS9100";
  if (/ISO 9001/i.test(notes)) return "ISO 9001";
  if (/\bITAR\b/i.test(notes)) return "ITAR";
  return null;
}

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;

function clipMeta(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  const cut = Math.max(sliced.lastIndexOf(" "), sliced.lastIndexOf("."));
  return `${(cut >= 40 ? sliced.slice(0, cut) : sliced).trimEnd()}…`;
}

function firstFitting(candidates: string[], max: number): string {
  return candidates.find((item) => item.length <= max) ?? clipMeta(candidates[candidates.length - 1] ?? "", max);
}

export function shopPageCopy(shop: Shop): { title: string; description: string } {
  const primary = processMeta(shop.processes[0] ?? orderedProcesses(shop.processes)[0]);
  const cert = claimedCert(shop.notes);
  const place = placeLine(shop);
  const stateBit = shop.state || "";
  const moqTitle = shop.moqBasis === "published" ? `MOQ ${shop.minMoq}` : null;
  const title = firstFitting(
    [
      moqTitle ? `${shop.name} — ${primary.label}, ${moqTitle}, ${place}` : `${shop.name} — ${primary.label}, ${place}`,
      stateBit
        ? moqTitle
          ? `${shop.name} — ${primary.label}, ${moqTitle}, ${stateBit}`
          : `${shop.name} — ${primary.label}, ${stateBit}`
        : moqTitle
          ? `${shop.name} — ${primary.label}, ${moqTitle}`
          : `${shop.name} — ${primary.label}`,
      stateBit
        ? moqTitle
          ? `${shop.name} — ${primary.short}, ${moqTitle}, ${stateBit}`
          : `${shop.name} — ${primary.short}, ${stateBit}`
        : `${shop.name} — ${primary.short}`,
      stateBit ? `${shop.name} — ${primary.label}, ${stateBit}` : `${shop.name} — ${primary.label}`,
      stateBit ? `${shop.name} — ${primary.short}, ${stateBit}` : `${shop.name} — ${primary.short}`,
      shop.name,
    ],
    TITLE_MAX,
  );

  const kind = shop.kind === "network" ? "network" : "shop";
  const minimum = shop.moqBasis === "published" ? `Published minimum ${shop.minMoq}.` : "Minimum order is not published.";
  const certLine = cert ? ` ${cert} claimed.` : "";
  const rfqLine = shop.rfqEmail ? " Direct RFQ on the listing." : " Specs and quote path on the listing.";
  const inPlace = shop.city && shop.state ? `${shop.city}, ${shop.state}` : shop.state || shop.city || "";
  const description = clipMeta(
    firstFitting(
      [
        inPlace
          ? `${shop.name} ${primary.label} ${kind} in ${inPlace}. ${minimum}${certLine}${rfqLine}`
          : `${shop.name} ${primary.label} ${kind}. ${minimum}${certLine}${rfqLine}`,
        inPlace
          ? `${shop.name} ${primary.label} in ${inPlace}. ${minimum}${certLine}${rfqLine}`
          : `${shop.name} ${primary.label}. ${minimum}${certLine}${rfqLine}`,
        inPlace ? `${shop.name} ${primary.label} in ${inPlace}. ${minimum}${certLine}` : `${shop.name} ${primary.label}. ${minimum}${certLine}`,
        shop.state ? `${shop.name} ${primary.label} in ${shop.state}. ${minimum}` : `${shop.name} ${primary.label}. ${minimum}`,
      ],
      DESCRIPTION_MAX,
    ),
    DESCRIPTION_MAX,
  );
  return { title, description: description.endsWith(".") || description.endsWith("…") ? description : `${description}.` };
}
