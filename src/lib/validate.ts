import { PROCESSES, STATE_NAMES, type ProcessId, type Shop } from "./catalog";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROCESS_IDS = new Set<string>(PROCESSES.map((item) => item.id));

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export function honeypotFilled(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const trap = clean((body as { company_fax?: unknown }).company_fax, 200);
  return trap.length > 0;
}

export type ShopIntake = {
  shopName: string;
  website: string;
  city: string | null;
  state: string | null;
  processes: ProcessId[];
  minMoq: number | null;
  leadTime: string | null;
  contactEmail: string;
  note: string | null;
};

export type ShopClaim = {
  shopId: string;
  name: string;
  role: string;
  email: string;
  domainNote: string | null;
  specUpdate: string;
  sweetSpot: string | null;
};

function httpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".");
  } catch {
    return false;
  }
}

function wholeNumber(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
  if (!Number.isInteger(number) || number < 1 || number > 100_000) return null;
  return number;
}

function processIds(value: unknown): ProcessId[] | null {
  const raw = Array.isArray(value) ? value.map((item) => String(item)) : typeof value === "string" ? value.split(",") : [];
  const ids = raw.map((item) => item.trim().toLowerCase()).filter(Boolean);
  if (ids.length < 1 || ids.some((id) => !PROCESS_IDS.has(id))) return null;
  return [...new Set(ids)] as ProcessId[];
}

function shopNameFromWebsite(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, "").slice(0, 120);
  } catch {
    return "";
  }
}

export function emailMatchesShop(email: string, website: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  let host = "";
  try {
    host = new URL(website).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return false;
  }
  if (!domain || !host) return false;
  return domain === host || host.endsWith(`.${domain}`) || domain.endsWith(`.${host}`);
}

export function parseIntake(body: unknown): { ok: true; value: ShopIntake } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing shop." };
  const record = body as Record<string, unknown>;
  const website = clean(record.website, 300);
  const contactEmail = clean(record.contactEmail, 200).toLowerCase();
  const givenName = clean(record.shopName, 120);
  const city = clean(record.city, 80);
  const state = clean(record.state, 2).toUpperCase();
  const leadTime = clean(record.leadTime, 400);
  const note = clean(record.note, 2000);
  const processesGiven = !(
    record.processes == null ||
    record.processes === "" ||
    (Array.isArray(record.processes) && record.processes.length === 0)
  );
  const processes = processesGiven ? processIds(record.processes) : [];
  const moqGiven = !(record.minMoq == null || record.minMoq === "");
  const minMoq = moqGiven ? wholeNumber(record.minMoq) : null;

  if (!httpsUrl(website)) return { ok: false, error: "Website must be an https URL." };
  if (!EMAIL.test(contactEmail)) return { ok: false, error: "A real contact email is required." };
  const shopName = givenName.length >= 2 ? givenName : shopNameFromWebsite(website);
  if (shopName.length < 2) return { ok: false, error: "Shop name is required." };
  if (givenName.length > 0 && givenName.length < 2) return { ok: false, error: "Shop name is required." };
  if (city.length > 0 && city.length < 2) return { ok: false, error: "City is required." };
  if (state && !STATE_NAMES[state]) return { ok: false, error: "State must be a US postal code." };
  if (processesGiven && !processes) return { ok: false, error: "Choose at least one published process." };
  if (moqGiven && minMoq === null) return { ok: false, error: "MOQ must be a whole number from 1 to 100000." };
  if (leadTime.length > 0 && leadTime.length < 3) return { ok: false, error: "Lead time is required." };

  return {
    ok: true,
    value: {
      shopName,
      website,
      city: city || null,
      state: state || null,
      processes: processes ?? [],
      minMoq,
      leadTime: leadTime || null,
      contactEmail,
      note: note || null,
    },
  };
}

export function parseClaim(body: unknown, shop: Shop | undefined): { ok: true; value: ShopClaim } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing claim." };
  const record = body as Record<string, unknown>;
  const shopId = clean(record.shopId, 80);
  const name = clean(record.name, 120);
  const role = clean(record.role, 80);
  const email = clean(record.email, 200).toLowerCase();
  const domainNote = clean(record.domainNote, 300);
  const specUpdate = clean(record.specUpdate, 2000);
  const sweetSpot = clean(record.sweetSpot, 200);

  if (!shop || shop.id !== shopId) return { ok: false, error: "That shop is not in the catalog." };
  if (name.length < 2) return { ok: false, error: "Your name is required." };
  if (role.length < 2) return { ok: false, error: "Your role is required." };
  if (!EMAIL.test(email)) return { ok: false, error: "A work email is required." };
  if (specUpdate.length > 0 && specUpdate.length < 8) return { ok: false, error: "Add a little more detail, or leave the spec update blank." };
  if (sweetSpot.length > 0 && sweetSpot.length < 8) return { ok: false, error: "Add a little more detail, or leave the sweet-spot job blank." };
  if (!emailMatchesShop(email, shop.websiteUrl) && domainNote.length < 8) {
    return { ok: false, error: "The email domain does not match the shop site. Add a note explaining the address." };
  }

  return {
    ok: true,
    value: {
      shopId,
      name,
      role,
      email,
      domainNote: domainNote || null,
      specUpdate,
      sweetSpot: sweetSpot || null,
    },
  };
}

export function parseDispatchEmail(body: unknown): { ok: true; email: string } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing email." };
  const email = clean((body as { email?: unknown }).email, 200).toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, error: "Email is required." };
  return { ok: true, email };
}

export type PartnerInquiry = {
  kind: "featured" | "sponsor";
  name: string;
  company: string;
  email: string;
  website: string | null;
  notes: string;
};

export function parsePartner(body: unknown): { ok: true; value: PartnerInquiry } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing inquiry." };
  const record = body as Record<string, unknown>;
  const kind = record.kind === "featured" || record.kind === "sponsor" ? record.kind : null;
  const name = clean(record.name, 80);
  const company = clean(record.company, 120);
  const email = clean(record.email, 200).toLowerCase();
  const website = clean(record.website, 300);
  const notes = clean(record.notes, 2000);
  if (!kind) return { ok: false, error: "Choose a featured listing or a dispatch sponsorship." };
  if (name.length < 2) return { ok: false, error: "Name is required." };
  if (company.length < 2) return { ok: false, error: "Company is required." };
  if (!EMAIL.test(email)) return { ok: false, error: "Email is required." };
  if (website && !httpsUrl(website)) return { ok: false, error: "Website must be an https URL." };
  if (notes.length < 8) return { ok: false, error: "Add a short note." };
  return { ok: true, value: { kind, name, company, email, website: website || null, notes } };
}

export function parseSubscribe(
  body: unknown,
): { ok: true; email: string; sourcePath: string } | { ok: false; error: string } {
  const email = parseDispatchEmail(body);
  if (!email.ok) return email;
  const raw = body && typeof body === "object" ? clean((body as { sourcePath?: unknown }).sourcePath, 200) : "";
  const sourcePath = raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("://") && !raw.includes("\\") ? raw : "/";
  return { ok: true, email: email.email, sourcePath };
}
