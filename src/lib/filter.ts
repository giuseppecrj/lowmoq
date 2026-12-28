import {
  LEAD_BANDS,
  MATERIAL_FAMILIES,
  MOQ_TIERS,
  PROCESSES,
  STATE_NAMES,
  leadBand,
  materialFamilies,
  moqTier,
  publishedMoq,
  DFM_CHECKS,
  hasVerifiedMcp,
  type DfmCheck,
  type LeadBandId,
  type MaterialFamilyId,
  type MoqTierId,
  type ProcessId,
  type ProcessMode,
  type Shop,
  type SortId,
  type ViewId,
} from "./catalog";

export type FilterState = {
  q: string;
  processes: ProcessId[];
  processMode: ProcessMode;
  moq: MoqTierId | null;
  qty: number | null;
  includeUnpublished: boolean;
  states: string[];
  materials: MaterialFamilyId[];
  lead: LeadBandId | null;
  prototypeOnly: boolean;
  dfmOnly: boolean;
  floorOnly: boolean;
  hasMcp: boolean;
  dfmCheck: DfmCheck | null;
  sort: SortId;
  view: ViewId;
};

export const DEFAULT_STATE: FilterState = {
  q: "",
  processes: [],
  processMode: "any",
  moq: null,
  qty: null,
  includeUnpublished: false,
  states: [],
  materials: [],
  lead: null,
  prototypeOnly: false,
  dfmOnly: false,
  floorOnly: false,
  hasMcp: false,
  dfmCheck: null,
  sort: "moq",
  view: "plate",
};

const PROCESS_IDS = new Set<string>(PROCESSES.map((item) => item.id));
const MATERIAL_IDS = new Set<string>(MATERIAL_FAMILIES.map((item) => item.id));
const LEAD_IDS = new Set<string>(LEAD_BANDS.map((item) => item.id));
const MOQ_IDS = new Set<string>(MOQ_TIERS.map((item) => item.id));
const DFM_CHECK_IDS = new Set<string>(DFM_CHECKS.map((item) => item.id));

type QueryInput = Record<string, string | string[] | undefined>;

function list(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value : [value];
  return raw.flatMap((item) => item.split(",")).map((item) => item.trim()).filter(Boolean);
}

function flag(value: string | string[] | undefined): boolean {
  const first = list(value)[0]?.toLowerCase();
  return first === "1" || first === "true" || first === "yes";
}

export function parseState(input: QueryInput): FilterState {
  const processes = list(input.process)
    .map((item) => item.toLowerCase())
    .filter((item): item is ProcessId => PROCESS_IDS.has(item));
  const uniqueProcesses = [...new Set(processes)];

  const moqRaw = list(input.moq)[0]?.toLowerCase() ?? "";
  const moq = MOQ_IDS.has(moqRaw) ? (moqRaw as MoqTierId) : null;
  const qtyRaw = list(input.qty)[0] ?? "";
  const qtyNumber = /^\d+$/.test(qtyRaw) ? Number(qtyRaw) : NaN;
  const qty = Number.isInteger(qtyNumber) && qtyNumber >= 1 && qtyNumber <= 100000 ? qtyNumber : null;

  const states = list(input.state)
    .map((item) => item.toUpperCase())
    .filter((item) => Boolean(STATE_NAMES[item]));
  const uniqueStates = [...new Set(states)];

  const materials = list(input.material)
    .map((item) => item.toLowerCase())
    .filter((item): item is MaterialFamilyId => MATERIAL_IDS.has(item));
  const uniqueMaterials = [...new Set(materials)];

  const leadRaw = list(input.lead)[0]?.toLowerCase() ?? "";
  const lead = LEAD_IDS.has(leadRaw) ? (leadRaw as LeadBandId) : null;
  const dfmCheckRaw = list(input.dfmCheck)[0]?.toLowerCase() ?? "";
  const dfmCheck = DFM_CHECK_IDS.has(dfmCheckRaw) ? (dfmCheckRaw as DfmCheck) : null;

  const modeRaw = list(input.mode)[0]?.toLowerCase();
  const processMode: ProcessMode = modeRaw === "all" ? "all" : "any";

  const sortRaw = list(input.sort)[0]?.toLowerCase();
  const sort: SortId =
    sortRaw === "lead" || sortRaw === "fastest" ? "lead" : sortRaw === "az" || sortRaw === "alpha" ? "az" : "moq";

  const viewRaw = list(input.view)[0]?.toLowerCase();
  const view: ViewId = viewRaw === "table" || viewRaw === "ledger" || viewRaw === "spec" ? "table" : "plate";

  return {
    q: list(input.q).join(" ").slice(0, 120),
    processes: uniqueProcesses,
    processMode,
    moq,
    qty,
    includeUnpublished: flag(input.unpublished),
    states: uniqueStates,
    materials: uniqueMaterials,
    lead,
    prototypeOnly: flag(input.proto),
    dfmOnly: flag(input.dfm),
    floorOnly: flag(input.floor),
    hasMcp: flag(input.hasMcp) || flag(input.mcp),
    dfmCheck,
    sort,
    view,
  };
}

export function stateToQuery(state: FilterState): string {
  const params = new URLSearchParams();
  if (state.q.trim()) params.set("q", state.q.trim());
  if (state.processes.length) params.set("process", state.processes.join(","));
  if (state.processMode !== "any") params.set("mode", state.processMode);
  if (state.moq) params.set("moq", state.moq);
  if (state.qty) params.set("qty", String(state.qty));
  if (state.includeUnpublished) params.set("unpublished", "1");
  if (state.states.length) params.set("state", state.states.map((code) => code.toLowerCase()).join(","));
  if (state.materials.length) params.set("material", state.materials.join(","));
  if (state.lead) params.set("lead", state.lead);
  if (state.prototypeOnly) params.set("proto", "1");
  if (state.dfmOnly) params.set("dfm", "1");
  if (state.floorOnly) params.set("floor", "1");
  if (state.hasMcp) params.set("hasMcp", "1");
  if (state.dfmCheck) params.set("dfmCheck", state.dfmCheck);
  if (state.sort !== "moq") params.set("sort", state.sort);
  if (state.view !== "plate") params.set("view", "ledger");
  const query = params.toString();
  return query ? `?${query}` : "";
}

function haystack(shop: Shop): string {
  return [
    shop.name,
    shop.city,
    shop.state,
    shop.placeDetail ?? "",
    shop.address ?? "",
    shop.notes,
    shop.materials.join(" "),
    shop.typicalLeadTime,
    shop.kind,
    shop.processes.join(" "),
    shop.mcpUrl ?? "",
    shop.dfmCheck ?? "",
    shop.agentNote ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

export function filterShops(shops: Shop[], state: FilterState): Shop[] {
  const tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rows = shops.filter((shop) => {
    if (state.floorOnly && shop.kind !== "floor") return false;
    if (state.qty) {
      const published = publishedMoq(shop);
      const fits = published !== null && published <= state.qty;
      const unpublished = state.includeUnpublished && shop.moqBasis === "classified";
      if (!fits && !unpublished) return false;
    }
    if (state.moq) {
      if (shop.moqBasis === "published") {
        if (moqTier(shop.minMoq) !== state.moq) return false;
      } else if (!state.includeUnpublished) {
        return false;
      }
    }
    if (state.states.length && !state.states.includes(shop.state)) return false;
    if (state.materials.length) {
      const families = materialFamilies(shop);
      if (!state.materials.some((id) => families.includes(id))) return false;
    }
    if (state.lead && leadBand(shop.typicalLeadTime) !== state.lead) return false;
    if (state.prototypeOnly && !shop.acceptsOneOffPrototypes) return false;
    if (state.dfmOnly && !shop.dfmSupport) return false;
    if (state.hasMcp && !hasVerifiedMcp(shop)) return false;
    if (state.dfmCheck && shop.dfmCheck !== state.dfmCheck) return false;
    if (state.processes.length) {
      const has = (id: ProcessId) => shop.processes.includes(id);
      const matched = state.processMode === "all" ? state.processes.every(has) : state.processes.some(has);
      if (!matched) return false;
    }
    if (tokens.length) {
      const hay = haystack(shop);
      if (!tokens.every((token) => hay.includes(token))) return false;
    }
    return true;
  });

  return rows.sort((a, b) => compareShops(a, b, state.sort));
}

function compareShops(a: Shop, b: Shop, sort: SortId): number {
  if (sort === "moq") {
    const rank = (shop: Shop) => (shop.moqBasis === "published" ? shop.minMoq : 1_000_000);
    return rank(a) - rank(b) || a.name.localeCompare(b.name, "en");
  }
  if (sort === "lead") {
    const rank = (shop: Shop) => {
      const band = leadBand(shop.typicalLeadTime);
      if (band === "days") return 0;
      if (band === "weeks") return 1;
      return 2;
    };
    return rank(a) - rank(b) || a.name.localeCompare(b.name, "en");
  }
  return a.name.localeCompare(b.name, "en");
}

export function activeFilterCount(state: FilterState): number {
  return (
    state.processes.length +
    state.states.length +
    state.materials.length +
    (state.moq ? 1 : 0) +
    (state.qty ? 1 : 0) +
    (state.includeUnpublished ? 1 : 0) +
    (state.lead ? 1 : 0) +
    (state.prototypeOnly ? 1 : 0) +
    (state.dfmOnly ? 1 : 0) +
    (state.floorOnly ? 1 : 0) +
    (state.hasMcp ? 1 : 0) +
    (state.dfmCheck ? 1 : 0)
  );
}

export function bareLanding(state: FilterState): boolean {
  return (
    !state.q.trim() &&
    !state.prototypeOnly &&
    !state.dfmOnly &&
    !state.floorOnly &&
    !state.hasMcp &&
    state.dfmCheck === null &&
    state.materials.length === 0 &&
    state.lead === null &&
    state.qty === null &&
    !state.includeUnpublished &&
    state.processMode === "any" &&
    state.sort === "moq" &&
    state.view === "plate"
  );
}
