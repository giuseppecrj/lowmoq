import { shops } from "@/data/shops";
import { PROCESSES, type ProcessId } from "./catalog";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROCESS_IDS = new Set<string>(PROCESSES.map((item) => item.id));

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export type RfqLead = {
  process: ProcessId;
  material: string;
  quantity: string;
  repeatVolume: string;
  toleranceFinish: string;
  cadReady: "yes" | "no";
  targetDate: string;
  buyerEmail: string | null;
  shopSlugs: string[];
  notes: string | null;
};

export function parseRfqLead(body: unknown): { ok: true; value: RfqLead } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing RFQ." };
  const record = body as Record<string, unknown>;
  const process = clean(record.process, 40).toLowerCase();
  const material = clean(record.material, 120);
  const quantity = clean(record.quantity, 20);
  const repeatVolume = clean(record.repeatVolume, 40);
  const toleranceFinish = clean(record.toleranceFinish, 400);
  const cadReady = clean(record.cadReady, 8).toLowerCase();
  const targetDate = clean(record.targetDate, 40);
  const buyerEmail = clean(record.buyerEmail, 200).toLowerCase();
  const notes = clean(record.notes, 2000);
  const rawSlugs = Array.isArray(record.shopSlugs) ? record.shopSlugs.map((item) => clean(item, 80)) : [];
  const shopSlugs = [...new Set(rawSlugs.filter(Boolean))];

  if (!PROCESS_IDS.has(process)) return { ok: false, error: "Choose a process." };
  if (material.length < 2) return { ok: false, error: "Material or alloy is required." };
  if (!/^\d+$/.test(quantity) || Number(quantity) < 1) return { ok: false, error: "Quantity must be a whole number." };
  if (repeatVolume.length < 1) return { ok: false, error: "Annual repeat volume is required." };
  if (toleranceFinish.length < 2) return { ok: false, error: "Tolerance or finish is required." };
  if (cadReady !== "yes" && cadReady !== "no") return { ok: false, error: "Say whether CAD is ready." };
  if (targetDate.length < 4) return { ok: false, error: "Target delivery date is required." };
  if (buyerEmail && !EMAIL.test(buyerEmail)) return { ok: false, error: "Buyer email is not valid." };
  if (shopSlugs.length < 1 || shopSlugs.length > 3) return { ok: false, error: "Pick one to three direct shops." };

  for (const slug of shopSlugs) {
    const shop = shops.find((item) => item.id === slug);
    if (!shop || shop.kind !== "floor") return { ok: false, error: "Each shop must be a direct catalog shop." };
    if (!shop.processes.includes(process as ProcessId)) return { ok: false, error: "Each shop must list the selected process." };
    if (shop.moqBasis === "published" && shop.minMoq > Number(quantity)) {
      return { ok: false, error: "Each shop must publish a minimum at or below the quantity." };
    }
  }

  return {
    ok: true,
    value: {
      process: process as ProcessId,
      material,
      quantity,
      repeatVolume,
      toleranceFinish,
      cadReady,
      targetDate,
      buyerEmail: buyerEmail || null,
      shopSlugs,
      notes: notes || null,
    },
  };
}
