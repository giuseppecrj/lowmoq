import {
  PROCESSES,
  processMeta,
  publishedMoq,
  quoteMethodLabel,
  type ProcessId,
  type QuoteMethod,
  type Shop,
} from "./catalog";

export const BATCH_RFQ_MAX = 4;

export const FILE_KINDS = [
  { id: "step-iges", label: "STEP / IGES", formats: ["step", "iges"] },
  { id: "dxf-dwg", label: "DXF / DWG", formats: ["dxf", "dwg"] },
  { id: "stl-3mf", label: "STL / 3MF", formats: ["stl", "3mf"] },
  { id: "pdf", label: "2D PDF drawing", formats: ["pdf"] },
  { id: "gerber-bom-cpl", label: "Gerber / BOM / CPL", formats: ["gerber", "bom", "cpl"] },
] as const;

export type FileKindId = (typeof FILE_KINDS)[number]["id"];

export type BatchRfqDraft = {
  process: string;
  quantity: string;
  material: string;
  files: FileKindId[];
  tightCallouts: boolean;
  leadTime: string;
  notes: string;
};

export const EMPTY_BATCH_DRAFT: BatchRfqDraft = {
  process: "",
  quantity: "",
  material: "",
  files: [],
  tightCallouts: false,
  leadTime: "",
  notes: "",
};

export type CheckStatus = "FAIL" | "WARN" | "PASS";

export type BatchCheck = {
  id: string;
  status: CheckStatus;
  message: string;
};

export type ShopBadge = "Ready" | "Check warnings" | "Format/MOQ mismatch";

export type ShopBatchCheck = {
  slug: string;
  name: string;
  badge: ShopBadge;
  failures: string[];
  warnings: string[];
  publishedMoq: number | null;
  acceptedFormats: string[];
  quoteMethod: QuoteMethod | null;
  rfqEmail: string | null;
  quoteUrl: string;
};

export type BatchRfqEmail = {
  slug: string;
  name: string;
  to: string;
  subject: string;
  body: string;
  mailtoUrl: string;
  quoteUrl: string;
  quoteMethod: QuoteMethod | null;
};

export type BatchPreflight = {
  status: CheckStatus;
  checks: BatchCheck[];
};

const FILE_KIND_IDS = new Set<string>(FILE_KINDS.map((item) => item.id));

const FORMAT_CANON: Record<string, string> = {
  stp: "step",
  step: "step",
  igs: "iges",
  iges: "iges",
  x_t: "parasolid",
  xt: "parasolid",
  "x-t": "parasolid",
  x_b: "parasolid",
  parasolid: "parasolid",
  sldprt: "sldprt",
  stl: "stl",
  obj: "obj",
  "3mf": "3mf",
  dxf: "dxf",
  dwg: "dwg",
  pdf: "pdf",
  ai: "ai",
  sat: "sat",
  gerber: "gerber",
  gbr: "gerber",
  bom: "bom",
  cpl: "cpl",
};

const PROCESS_IDS = new Set<string>(PROCESSES.map((item) => item.id));

function clean(value: string | undefined, max: number): string {
  return (value ?? "").replace(/[\u0000-\u001F]/g, "").trim().slice(0, max);
}

export function isFileKind(value: string): value is FileKindId {
  return FILE_KIND_IDS.has(value);
}

export function fileKindLabel(id: FileKindId): string {
  return FILE_KINDS.find((item) => item.id === id)?.label ?? id;
}

function canonFormat(value: string): string {
  const key = value.trim().toLowerCase().replace(/^\./, "").replace(/\s+/g, "");
  return FORMAT_CANON[key] ?? key;
}

function selectedFormats(files: FileKindId[]): Set<string> {
  const formats = new Set<string>();
  for (const id of files) {
    const kind = FILE_KINDS.find((item) => item.id === id);
    if (!kind) continue;
    for (const format of kind.formats) formats.add(format);
  }
  return formats;
}

function unmatchedKinds(files: FileKindId[], accepted: string[]): FileKindId[] {
  if (!accepted.length || !files.length) return [];
  const allowed = new Set(accepted.map(canonFormat));
  if (allowed.has("bom")) allowed.add("cpl");
  return files.filter((id) => {
    const kind = FILE_KINDS.find((item) => item.id === id);
    if (!kind) return true;
    return !kind.formats.some((format) => allowed.has(format));
  });
}

export function parseQuantity(value: string): number | null {
  const trimmed = clean(value, 20);
  if (!/^\d+$/.test(trimmed)) return null;
  const quantity = Number(trimmed);
  return quantity >= 1 ? quantity : null;
}

export function processLabel(value: string): string {
  const trimmed = clean(value, 80);
  if (!trimmed) return "";
  if (PROCESS_IDS.has(trimmed)) return processMeta(trimmed as ProcessId).label;
  return trimmed;
}

export function inferBatchProcess(shops: Shop[], preferred = ""): string {
  const wanted = clean(preferred, 80);
  if (wanted && PROCESS_IDS.has(wanted)) return wanted;
  if (wanted) {
    const byLabel = PROCESSES.find((item) => item.label.toLowerCase() === wanted.toLowerCase());
    if (byLabel) return byLabel.id;
  }
  if (shops.length === 0) return "";
  const shared = PROCESSES.map((item) => item.id).filter((id) => shops.every((shop) => shop.processes.includes(id)));
  if (shared.length === 1) return shared[0] ?? "";
  if (shared.length > 1) return shared[0] ?? "";
  const counts = new Map<ProcessId, number>();
  for (const shop of shops) {
    for (const id of shop.processes) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  let best: ProcessId | "" = "";
  let bestCount = 0;
  for (const process of PROCESSES) {
    const count = counts.get(process.id) ?? 0;
    if (count > bestCount) {
      best = process.id;
      bestCount = count;
    }
  }
  return best;
}

export function quotePortalUrl(shop: Shop): string {
  return shop.websiteUrl;
}

function overallStatus(checks: BatchCheck[]): CheckStatus {
  if (checks.some((row) => row.status === "FAIL")) return "FAIL";
  if (checks.some((row) => row.status === "WARN")) return "WARN";
  return "PASS";
}

export function runBatchPreflight(draft: BatchRfqDraft): BatchPreflight {
  const process = clean(draft.process, 80);
  const quantity = clean(draft.quantity, 20);
  const material = clean(draft.material, 120);
  const files = draft.files.filter(isFileKind);
  const checks: BatchCheck[] = [];
  const hasSolid = files.includes("step-iges");
  const hasMesh = files.includes("stl-3mf");
  const hasDrawing = files.includes("pdf");

  if (process === "cnc-machining" && hasMesh && !hasSolid) {
    checks.push({
      id: "cnc_solid",
      status: "FAIL",
      message: "CNC machining was selected with only mesh files (STL / 3MF) and no solid CAD (STEP / IGES).",
    });
  } else if (process === "cnc-machining" && hasSolid) {
    checks.push({
      id: "cnc_solid",
      status: "PASS",
      message: "Solid CAD is marked for machining.",
    });
  }

  if (draft.tightCallouts && !hasDrawing) {
    checks.push({
      id: "drawing_for_callouts",
      status: "WARN",
      message: "Tight tolerances, anodizing, or masking is checked without a 2D PDF drawing.",
    });
  } else if (hasDrawing) {
    checks.push({
      id: "drawing_for_callouts",
      status: "PASS",
      message: "A 2D PDF drawing is marked.",
    });
  }

  const missing: string[] = [];
  if (!quantity) missing.push("quantity");
  if (!material) missing.push("material");
  if (missing.length) {
    checks.push({
      id: "required_fields",
      status: "WARN",
      message: `Missing ${missing.join(" and ")}.`,
    });
  } else {
    checks.push({
      id: "required_fields",
      status: "PASS",
      message: "Quantity and material are set.",
    });
  }

  return { status: overallStatus(checks), checks };
}

export function checkShopConstraints(shop: Shop, draft: BatchRfqDraft): ShopBatchCheck {
  const failures: string[] = [];
  const warnings: string[] = [];
  const acceptedFormats = shop.acceptedFormats ?? [];
  const files = draft.files.filter(isFileKind);
  const quantity = parseQuantity(draft.quantity);
  const floor = publishedMoq(shop);
  const quoteMethod = shop.quoteMethod ?? null;
  const rfqEmail = shop.rfqEmail ?? null;
  const quoteUrl = quotePortalUrl(shop);

  if (acceptedFormats.length && files.length) {
    const unmatched = unmatchedKinds(files, acceptedFormats);
    if (unmatched.length === files.length) {
      failures.push(
        `None of the selected file types match ${shop.name}'s accepted formats: ${acceptedFormats.join(", ")}.`,
      );
    } else if (unmatched.length) {
      warnings.push(
        `${shop.name} lists ${acceptedFormats.join(", ")}. These selected types are outside that list: ${unmatched.map(fileKindLabel).join(", ")}.`,
      );
    }
  } else if (!acceptedFormats.length) {
    warnings.push("Accepted file types are unpublished. Confirm formats before sending.");
  } else if (!files.length) {
    warnings.push("File types on hand are not set, so accepted formats cannot be checked.");
  }

  if (floor == null) {
    warnings.push("The shop did not print a piece floor. Ask before sending.");
  } else if (quantity == null) {
    warnings.push("Quantity is missing, so the published minimum cannot be checked.");
  } else if (quantity < floor) {
    failures.push(`Quantity ${quantity} is below the published minimum of ${floor}.`);
  }

  if ((quoteMethod === "email-only" || quoteMethod === "email-and-form") && !rfqEmail) {
    failures.push("Quote method expects email, but no verified RFQ email is listed.");
  }
  if ((quoteMethod === "web-form" || quoteMethod === "instant-quote") && !quoteUrl) {
    failures.push("Quote method expects a web quote path, but the shop website is missing.");
  }
  if (!quoteMethod && !rfqEmail && !quoteUrl) {
    failures.push("No quote method, RFQ email, or website is listed.");
  } else if (!quoteMethod) {
    warnings.push("Quote method is unpublished. Confirm how the shop takes RFQs.");
  }
  if (shop.kind === "network") {
    warnings.push("This listing is a network, not a direct floor.");
  }

  const badge: ShopBadge = failures.length ? "Format/MOQ mismatch" : warnings.length ? "Check warnings" : "Ready";
  return {
    slug: shop.id,
    name: shop.name,
    badge,
    failures,
    warnings,
    publishedMoq: floor,
    acceptedFormats,
    quoteMethod,
    rfqEmail,
    quoteUrl,
  };
}

function intakeLines(shop: Shop): string[] {
  const lines: string[] = [];
  const method = shop.quoteMethod;
  if (shop.rfqEmail) lines.push(`Email ${shop.rfqEmail}.`);
  if ((method === "web-form" || method === "instant-quote" || method === "email-and-form") && shop.websiteUrl) {
    lines.push(`Quote path: ${shop.websiteUrl}`);
  }
  if (method === "email-only") {
    lines.push("This shop takes quotes by email.");
  } else if (method === "email-and-form") {
    lines.push("This shop takes quotes by email or web form.");
  } else if (method === "web-form") {
    lines.push("Paste this text into the shop quote form. LOWMOQ does not submit it.");
  } else if (method === "instant-quote") {
    lines.push("Upload the files on the shop quote page. Keep this text for the notes field.");
  } else if (!lines.length) {
    lines.push("Confirm the shop quote path on the listing before sending.");
  }
  return lines;
}

export function buildBatchRfqEmail(shop: Shop, draft: BatchRfqDraft): BatchRfqEmail {
  const process = processLabel(draft.process);
  const quantity = clean(draft.quantity, 20);
  const material = clean(draft.material, 120);
  const leadTime = clean(draft.leadTime, 80);
  const notes = clean(draft.notes, 800);
  const files = draft.files.filter(isFileKind).map(fileKindLabel);
  const to = shop.rfqEmail ?? "";
  const subjectBits = ["RFQ", shop.name, process, quantity ? `${quantity} pcs` : ""].filter(Boolean);
  const subject = subjectBits.join(" · ");
  const body = [
    `Please quote this job for ${shop.name}.`,
    "",
    process ? `Process: ${process}` : "",
    `Quantity: ${quantity}`,
    `Material / alloy: ${material}`,
    files.length ? `Files on hand: ${files.join(", ")}` : "Files on hand:",
    draft.tightCallouts ? "Tight tolerances / anodizing / masking: yes. Callouts are on the drawing where needed." : "",
    leadTime ? `Target lead time: ${leadTime}` : "",
    notes ? `Notes: ${notes}` : "",
    shop.moqBasis === "published"
      ? `Published minimum on LOWMOQ: ${shop.minMoq}.`
      : "Minimum order is not published on LOWMOQ. Please confirm it on the quote.",
    shop.kind === "network" ? "Please name the shop and the country that will make the part." : "",
    "",
    "Quote intake:",
    ...intakeLines(shop),
    "",
    "Found via lowmoq.org",
  ]
    .filter((line, index, lines) => line !== "" || (index > 0 && lines[index - 1] !== ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const mailtoUrl = to ? `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : "";
  return {
    slug: shop.id,
    name: shop.name,
    to,
    subject,
    body,
    mailtoUrl,
    quoteUrl: quotePortalUrl(shop),
    quoteMethod: shop.quoteMethod ?? null,
  };
}

export function formatBatchEmail(email: BatchRfqEmail): string {
  return [`To: ${email.to || "(no verified rfqEmail)"}`, `Subject: ${email.subject}`, "", email.body].join("\n");
}

export function buildShortlistMarkdown(shops: Shop[], draft: BatchRfqDraft): string {
  const process = processLabel(draft.process) || "(not set)";
  const quantity = clean(draft.quantity, 20) || "(not set)";
  const material = clean(draft.material, 120) || "(not set)";
  const files = draft.files.filter(isFileKind).map(fileKindLabel);
  const lines = [
    "# LOWMOQ batch RFQ shortlist",
    "",
    `Process: ${process}`,
    `Quantity: ${quantity}`,
    `Material / alloy: ${material}`,
    `Files on hand: ${files.length ? files.join(", ") : "(none marked)"}`,
    `Tight tolerances / anodizing / masking: ${draft.tightCallouts ? "yes" : "no"}`,
    draft.leadTime.trim() ? `Target lead time: ${clean(draft.leadTime, 80)}` : "",
    draft.notes.trim() ? `Notes: ${clean(draft.notes, 800)}` : "",
    "",
    "LOWMOQ does not email the shops. Copy each draft or open it in your mail app.",
    "",
  ].filter((line, index, all) => line !== "" || (index > 0 && all[index - 1] !== ""));

  for (const shop of shops) {
    const check = checkShopConstraints(shop, draft);
    const email = buildBatchRfqEmail(shop, draft);
    lines.push(`## ${shop.name}`);
    lines.push("");
    lines.push(`Compatibility: ${check.badge}`);
    if (check.quoteMethod) lines.push(`Quote method: ${quoteMethodLabel(check.quoteMethod)}`);
    for (const item of check.failures) lines.push(`- ${item}`);
    for (const item of check.warnings) lines.push(`- ${item}`);
    lines.push("");
    lines.push("```");
    lines.push(formatBatchEmail(email));
    lines.push("```");
    lines.push("");
  }
  return `${lines.join("\n").trim()}\n`;
}

export function selectedFormatSet(files: FileKindId[]): Set<string> {
  return selectedFormats(files);
}
