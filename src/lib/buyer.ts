import { orderedProcesses, processMeta, publishedMoq, type ProcessId, type Shop } from "./catalog";

export const FINDER_PILLS: { id: string; label: string; processes: ProcessId[] }[] = [
  { id: "cnc", label: "CNC Parts", processes: ["cnc-machining"] },
  { id: "sheet", label: "Sheet Metal", processes: ["sheet-metal"] },
  { id: "print", label: "3D Printing", processes: ["3d-printing"] },
  { id: "mold", label: "Injection Molding", processes: ["injection-molding"] },
  { id: "pcb", label: "PCBs / Electronics", processes: ["pcb"] },
  { id: "urethane", label: "Urethane / Plastics", processes: ["urethane-casting", "silicone"] },
  { id: "sew", label: "Cut & Sew", processes: ["soft-goods"] },
  { id: "craft", label: "Wood & Ceramics", processes: ["woodworking", "ceramics"] },
];

export const QTY_PRESETS = [1, 10, 25, 50, 100] as const;

export type RfqDraft = {
  partName: string;
  process: string;
  material: string;
  quantity: string;
  followOnQty: string;
  shipDate: string;
  notes: string;
  cadReady: string;
  buyerEmail: string;
  buyerNotes: string;
};

export const EMPTY_RFQ: RfqDraft = {
  partName: "",
  process: "",
  material: "",
  quantity: "",
  followOnQty: "",
  shipDate: "",
  notes: "",
  cadReady: "",
  buyerEmail: "",
  buyerNotes: "",
};

export function sameProcesses(current: ProcessId[], wanted: ProcessId[]): boolean {
  if (current.length !== wanted.length) return false;
  const have = new Set(current);
  return wanted.every((id) => have.has(id));
}

function processIdFromLabel(label: string, shop?: Shop): ProcessId | null {
  const needle = label.trim().toLowerCase();
  if (shop) {
    const match = orderedProcesses(shop.processes).find((id) => processMeta(id).label.toLowerCase() === needle);
    if (match) return match;
    if (!needle) return orderedProcesses(shop.processes)[0] ?? null;
  }
  const found = FINDER_PILLS.find((pill) => pill.label.toLowerCase() === needle);
  if (found) return found.processes[0] ?? null;
  return null;
}

export function rfqDeliverables(processLabel: string, shop?: Shop): string {
  const id = processIdFromLabel(processLabel, shop);
  if (id === "soft-goods") {
    return "I will provide the tech pack, size breakdown, and fabric specifications.";
  }
  if (id === "pcb") {
    return "I will provide Gerber or ODB++ files, board specifications, and a BOM if parts are assembled.";
  }
  if (id === "woodworking" || id === "ceramics") {
    return "I will provide a drawing or a sample, plus the material and finish.";
  }
  if (id === "3d-printing" || id === "urethane-casting" || id === "silicone") {
    return "I will provide a STEP file and the material, color, and finish.";
  }
  if (id === "injection-molding" || id === "casting" || id === "thermoforming" || id === "stamping") {
    return "I will provide a STEP file and a drawing with the critical tolerances. Please separate tooling from the piece price.";
  }
  return "I will provide a STEP file and an engineering drawing with the critical tolerances.";
}

function quantityNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const number = Number(trimmed);
  return number >= 1 ? number : null;
}

export function buildRfqText(draft: RfqDraft, shop?: Shop): string {
  const lines = ["RFQ", ""];
  if (draft.partName.trim()) lines.push(`Part / project: ${draft.partName.trim()}`);
  if (draft.process.trim()) lines.push(`Process: ${draft.process.trim()}`);
  if (draft.material.trim()) lines.push(`Material: ${draft.material.trim()}`);
  if (draft.quantity.trim()) lines.push(`Quantity: ${draft.quantity.trim()}`);
  if (draft.followOnQty.trim()) lines.push(`Annual repeat volume: ${draft.followOnQty.trim()}`);
  if (draft.shipDate.trim()) lines.push(`Target delivery date: ${draft.shipDate.trim()}`);
  if (draft.notes.trim()) lines.push(`Tolerances / finish: ${draft.notes.trim()}`);
  if (draft.cadReady.trim()) lines.push(`CAD ready (STEP/DXF): ${draft.cadReady.trim()}`);
  if (draft.buyerEmail.trim()) lines.push(`Buyer email: ${draft.buyerEmail.trim()}`);
  if (draft.buyerNotes.trim()) lines.push(`Notes: ${draft.buyerNotes.trim()}`);
  if (lines.length > 2) lines.push("");
  lines.push("Please quote this quantity and say whether a follow-on quantity changes the price or the lead time.");
  lines.push(rfqDeliverables(draft.process, shop));

  const qty = quantityNumber(draft.quantity);
  const floor = shop ? publishedMoq(shop) : null;
  if (shop && qty && floor !== null && qty < floor) {
    lines.push(`The requested quantity is below the published minimum of ${floor}. Please confirm whether you will quote it.`);
  }
  if (shop && shop.moqBasis === "classified") {
    lines.push("This shop has not published a minimum order. Please confirm the minimum on the quote.");
  }
  if (shop?.kind === "network") {
    lines.push("Please name the shop and the country that will make the part.");
  }
  return lines.join("\n");
}

const DRAFT_KEY = "lowmoq-rfq-draft";
const CONTEXT_KEY = "lowmoq-rfq-context";

export function readRfqDraft(): RfqDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RfqDraft>;
    return { ...EMPTY_RFQ, ...parsed };
  } catch {
    return null;
  }
}

export function writeRfqDraft(draft: RfqDraft): void {
  window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function writeRfqContext(context: { process: string; quantity: string }): void {
  window.sessionStorage.setItem(CONTEXT_KEY, JSON.stringify(context));
}

export function readRfqContext(): { process: string; quantity: string } {
  if (typeof window === "undefined") return { process: "", quantity: "" };
  try {
    const raw = window.sessionStorage.getItem(CONTEXT_KEY);
    if (!raw) return { process: "", quantity: "" };
    const parsed = JSON.parse(raw) as { process?: string; quantity?: string };
    return { process: parsed.process ?? "", quantity: parsed.quantity ?? "" };
  } catch {
    return { process: "", quantity: "" };
  }
}
