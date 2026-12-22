import { processMeta, type ProcessId, type Shop } from "./catalog";

export type RfqEmailDraft = {
  process?: string;
  quantity?: string;
  material?: string;
  targetDate?: string;
  notes?: string;
};

export type RfqEmail = {
  to: string;
  subject: string;
  body: string;
  mailtoUrl: string;
  acceptedFormats: string[];
};

function clean(value: string | undefined, max: number): string {
  return (value ?? "").replace(/[\u0000-\u001F]/g, "").trim().slice(0, max);
}

function processLabel(value: string): string {
  const trimmed = clean(value, 80);
  if (!trimmed) return "";
  try {
    return processMeta(trimmed as ProcessId).label;
  } catch {
    return trimmed;
  }
}

function fileLine(shop: Shop): string {
  if (shop.acceptedFormats?.length) return shop.acceptedFormats.join(" / ");
  return "STEP / 2D PDF";
}

export function buildRfqEmail(shop: Shop, draft: RfqEmailDraft = {}): RfqEmail {
  const process = processLabel(draft.process ?? "");
  const quantity = clean(draft.quantity, 40);
  const material = clean(draft.material, 120);
  const targetDate = clean(draft.targetDate, 40);
  const notes = clean(draft.notes, 800);
  const acceptedFormats = shop.acceptedFormats ?? [];
  const files = fileLine(shop);
  const subjectBits = ["RFQ", shop.name, process, quantity ? `${quantity} pcs` : ""].filter(Boolean);
  const subject = subjectBits.join(" · ");
  const body = [
    `Please quote this job for ${shop.name}.`,
    "",
    process ? `Process: ${process}` : "",
    `Quantity: ${quantity}`,
    `Material / finish: ${material}`,
    "Critical tolerances (only where needed):",
    `Target ship date: ${targetDate}`,
    `Files attached: ${files}`,
    notes ? `Notes: ${notes}` : "",
    "",
    "Found via lowmoq.org",
  ]
    .filter((line, index, lines) => line !== "" || (index > 0 && lines[index - 1] !== ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const to = shop.rfqEmail ?? "";
  const mailtoUrl = to
    ? `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : "";

  return { to, subject, body, mailtoUrl, acceptedFormats };
}

export function isShopMailto(target: string, email: string): boolean {
  try {
    const url = new URL(target);
    return url.protocol === "mailto:" && decodeURIComponent(url.pathname).toLowerCase() === email.toLowerCase();
  } catch {
    return false;
  }
}
