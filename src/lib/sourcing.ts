const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Stored in `rfq_leads.repeat_volume` so a $149 sourcing request is distinct from a batch RFQ packet. */
export const SOURCING_MARKER = "sourcing-149";

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

function httpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

export type SourcingRequest = {
  name: string;
  email: string;
  part: string;
  process: string | null;
  quantity: string;
  materialFinish: string | null;
  locationCerts: string | null;
  cadUrl: string | null;
};

export function parseSourcingRequest(body: unknown): { ok: true; value: SourcingRequest } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Missing request." };
  const record = body as Record<string, unknown>;
  const name = clean(record.name, 80);
  const email = clean(record.email, 200).toLowerCase();
  const part = clean(record.part, 2000);
  const process = clean(record.process, 80);
  const quantity = clean(record.quantity, 40);
  const materialFinish = clean(record.materialFinish, 200);
  const locationCerts = clean(record.locationCerts, 400);
  const cadUrl = clean(record.cadUrl, 500);

  if (name.length < 2) return { ok: false, error: "Name is required." };
  if (!EMAIL.test(email)) return { ok: false, error: "Email is required." };
  if (part.length < 4) return { ok: false, error: "Describe the part." };
  if (quantity.length < 1) return { ok: false, error: "Quantity is required." };
  if (cadUrl && !httpUrl(cadUrl)) return { ok: false, error: "CAD or drawing link must be an http or https URL." };

  return {
    ok: true,
    value: {
      name,
      email,
      part,
      process: process || null,
      quantity,
      materialFinish: materialFinish || null,
      locationCerts: locationCerts || null,
      cadUrl: cadUrl || null,
    },
  };
}

export function sourcingNotes(value: SourcingRequest): string {
  return [
    `LOWMOQ $149 sourcing request (${SOURCING_MARKER})`,
    `name: ${value.name}`,
    `part: ${value.part}`,
    value.process ? `process: ${value.process}` : null,
    `quantity: ${value.quantity}`,
    value.materialFinish ? `materialFinish: ${value.materialFinish}` : null,
    value.locationCerts ? `locationCerts: ${value.locationCerts}` : null,
    value.cadUrl ? `cadUrl: ${value.cadUrl}` : null,
  ]
    .filter((line): line is string => Boolean(line))
    .join("\n");
}
