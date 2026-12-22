import { shops } from "@/data/shops";
import type { Shop } from "./catalog";

export type RfqCheckInput = {
  process?: string;
  files?: string[];
  material?: string;
  tolerance?: string;
  quantity?: string | number;
  finish?: string;
  needBy?: string;
  hasThreadsOrCriticalDims?: boolean;
  slug?: string;
};

export type ShopCheck = {
  slug: string;
  found: boolean;
  name: string | null;
  acceptedFormats: string[];
  unmatchedFiles: string[];
};

export type RfqCheckResult = {
  status: "ready" | "needs_info" | "will_likely_bounce";
  blockers: string[];
  warnings: string[];
  passed: string[];
  shopCheck?: ShopCheck;
};

const CAD_EXTS = new Set(["step", "stp", "iges", "igs", "x_t", "xt", "dxf", "dwg"]);
const MESH_IMAGE_EXTS = new Set(["stl", "obj", "3mf", "png", "jpg", "jpeg"]);
const DRAWING_EXTS = new Set(["pdf", "dwg", "dxf"]);
const STEP_EXTS = new Set(["step", "stp"]);
const SOLID_PROCESSES = new Set(["cnc-machining", "sheet-metal", "injection-molding", "casting"]);
const MACHINED_PROCESSES = new Set(["cnc-machining", "sheet-metal"]);
const VAGUE_MATERIALS = new Set([
  "metal",
  "aluminum",
  "aluminium",
  "steel",
  "stainless",
  "stainless steel",
  "plastic",
  "rubber",
]);
const METAL_WORDS = [
  "aluminum",
  "aluminium",
  "steel",
  "stainless",
  "brass",
  "copper",
  "titanium",
  "metal",
  "inconel",
  "bronze",
  "6061",
  "7075",
];
const PROCESS_ALIASES: Record<string, string> = {
  "pcb-assembly": "pcb",
  pcbassembly: "pcb",
  "cut-and-sew": "soft-goods",
  cutandsew: "soft-goods",
  "soft goods": "soft-goods",
};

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
};

export function coerceQuantity(value: unknown): string | { error: string } | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) {
      return { error: "quantity must be a positive finite number or a string." };
    }
    return String(value);
  }
  return { error: "quantity must be a positive finite number or a string." };
}

function clean(value: string | undefined): string {
  return (value ?? "").replace(/[\u0000-\u001F]/g, "").trim();
}

function normalizeProcess(value: string | undefined): string {
  const raw = clean(value).toLowerCase().replace(/[_/]+/g, "-").replace(/\s+/g, "-");
  return PROCESS_ALIASES[raw] ?? raw;
}

function fileExt(name: string): string {
  const trimmed = clean(name).toLowerCase().replace(/^\./, "");
  if (!trimmed) return "";
  const base = trimmed.split(/[\\/]/).pop() ?? trimmed;
  const dot = base.lastIndexOf(".");
  if (dot >= 0) return base.slice(dot + 1);
  return base;
}

function canonFormat(value: string): string {
  const key = value.trim().toLowerCase().replace(/^\./, "").replace(/\s+/g, "");
  return FORMAT_CANON[key] ?? key;
}

function hasExt(files: string[], allowed: Set<string>): boolean {
  return files.some((file) => allowed.has(fileExt(file)));
}

function parseQuantities(value: string): number[] {
  return [...value.matchAll(/\d+(?:\.\d+)?/g)]
    .map((match) => Number(match[0]))
    .filter((item) => Number.isFinite(item) && item > 0);
}

function hasCalendarDate(value: string): boolean {
  return /\b\d{4}-\d{2}-\d{2}\b/.test(value) || /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/.test(value);
}

function isRushNeedBy(value: string): boolean {
  const text = value.toLowerCase();
  return /\b(asap|urgent|rush)\b/.test(text) && !hasCalendarDate(value);
}

function isVagueMaterial(value: string): boolean {
  const text = value.toLowerCase().replace(/[^a-z0-9+\s-]/g, " ").replace(/\s+/g, " ").trim();
  if (VAGUE_MATERIALS.has(text)) return true;
  if (/\d/.test(text)) return false;
  if (/\b(delrin|pom|acetal|peek|ultem|nylon|abs|ptfe|teflon|304|316|17-4|4140|1018|mic6)\b/.test(text)) {
    return false;
  }
  return VAGUE_MATERIALS.has(text);
}

function looksMetal(material: string, process: string): boolean {
  if (MACHINED_PROCESSES.has(process)) return true;
  const text = material.toLowerCase();
  return METAL_WORDS.some((word) => text.includes(word));
}

function hasExplicitGeneralTolerance(value: string): boolean {
  const text = value.toLowerCase();
  if (!text) return false;
  if (/iso\s*2768/.test(text)) return true;
  return /\d/.test(text);
}

function isAmbiguousTolerance(value: string): boolean {
  const text = value.toLowerCase();
  if (!text || /\d/.test(text)) return false;
  return /\b(not critical|standard)\b/.test(text);
}

function tightTolerance(value: string): boolean {
  const text = value.toLowerCase().replace(/,/g, "");
  const matches = [...text.matchAll(/(?:±|\+\/-|\+-)?\s*(\d*\.?\d+)\s*(mm|millimeters?|in(?:ch(?:es)?)?|")?/g)];
  for (const match of matches) {
    const amount = Number(match[1]);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const unit = match[2] ?? "";
    if (unit.startsWith("mm") || unit.startsWith("millimeter")) {
      if (amount < 0.025) return true;
      continue;
    }
    if (unit === '"' || unit.startsWith("in") || unit === "") {
      if (unit === "" && amount >= 1) continue;
      if (amount < 0.001) return true;
    }
  }
  return /±\s*0*\.0005\s*"?/.test(text);
}

function unmatchedAgainstShop(files: string[], accepted: string[]): string[] {
  const allowed = new Set(accepted.map(canonFormat));
  const unmatched: string[] = [];
  for (const file of files) {
    const ext = fileExt(file);
    if (!ext) continue;
    if (!allowed.has(canonFormat(ext))) unmatched.push(file);
  }
  return unmatched;
}

function shopBySlug(slug: string): Shop | undefined {
  return shops.find((item) => item.id === slug);
}

export function hasMeaningfulRfqField(input: RfqCheckInput): boolean {
  if (clean(input.process)) return true;
  if (input.files?.some((file) => clean(file))) return true;
  if (clean(input.material)) return true;
  if (clean(input.tolerance)) return true;
  if (typeof input.quantity === "number" && Number.isFinite(input.quantity) && input.quantity > 0) return true;
  if (typeof input.quantity === "string" && clean(input.quantity)) return true;
  if (clean(input.finish)) return true;
  if (clean(input.needBy)) return true;
  if (typeof input.hasThreadsOrCriticalDims === "boolean") return true;
  if (clean(input.slug)) return true;
  return false;
}

export function checkRfq(input: RfqCheckInput): RfqCheckResult {
  const process = normalizeProcess(input.process);
  const files = (input.files ?? []).map(clean).filter(Boolean);
  const material = clean(input.material);
  const tolerance = clean(input.tolerance);
  const quantityValue = coerceQuantity(input.quantity);
  const quantity = typeof quantityValue === "string" ? clean(quantityValue) : "";
  const finish = clean(input.finish);
  const needBy = clean(input.needBy);
  const slug = clean(input.slug);
  const blockers: string[] = [];
  const warnings: string[] = [];
  const passed: string[] = [];
  let bounce = false;
  let needsInfo = false;

  if (files.length && SOLID_PROCESSES.has(process)) {
    const meshOnly = files.every((file) => MESH_IMAGE_EXTS.has(fileExt(file)));
    const hasCad = hasExt(files, CAD_EXTS);
    if (meshOnly && !hasCad) {
      bounce = true;
      blockers.push(
        "US shops quoting CNC, sheet metal, injection molding, or casting need a native CAD, STEP, or DXF solid. Mesh files and screenshots (STL, OBJ, 3MF, PNG, JPG) are not enough.",
      );
    } else {
      passed.push("cad_files");
    }
  }

  if (input.hasThreadsOrCriticalDims === true) {
    if (!hasExt(files, DRAWING_EXTS)) {
      bounce = true;
      blockers.push(
        "Threads, GD&T, and critical datums need a 2D drawing (PDF, DWG, or DXF). A STEP file does not carry those callouts.",
      );
    } else {
      passed.push("drawing_for_threads");
    }
  }

  if (material) {
    if (isVagueMaterial(material)) {
      needsInfo = true;
      blockers.push(
        `Material "${material}" is too vague. Name the alloy or grade, for example 6061-T6, 304 SS, or Delrin/POM.`,
      );
    } else {
      passed.push("material_grade");
    }
  }

  if (needBy) {
    if (isRushNeedBy(needBy)) {
      needsInfo = true;
      blockers.push('Need-by is ASAP, urgent, or rush with no calendar date. Give a real target date, for example 2027-01-15.');
    } else {
      passed.push("need_by_date");
    }
  }

  if (!quantity) {
    needsInfo = true;
    blockers.push("Quantity is missing. Give an exact piece count or a tiered breakdown, for example 5 / 25 / 100.");
  } else {
    passed.push("quantity");
  }

  let shopCheck: ShopCheck | undefined;
  if (slug) {
    const shop = shopBySlug(slug);
    if (!shop) {
      shopCheck = { slug, found: false, name: null, acceptedFormats: [], unmatchedFiles: [] };
      warnings.push(`Shop slug "${slug}" is not in the LOWMOQ catalog.`);
    } else {
      const acceptedFormats = shop.acceptedFormats ?? [];
      const unmatchedFiles = acceptedFormats.length ? unmatchedAgainstShop(files, acceptedFormats) : [];
      shopCheck = {
        slug: shop.id,
        found: true,
        name: shop.name,
        acceptedFormats,
        unmatchedFiles,
      };
      if (acceptedFormats.length && unmatchedFiles.length) {
        bounce = true;
        blockers.push(
          `${shop.name} lists accepted files as ${acceptedFormats.join(", ")}. These files are outside that list: ${unmatchedFiles.join(", ")}.`,
        );
      } else if (acceptedFormats.length && files.length) {
        passed.push("shop_formats");
      }
    }
  }

  if (hasExt(files, STEP_EXTS) && !hasExt(files, new Set(["pdf"])) && !hasExplicitGeneralTolerance(tolerance)) {
    warnings.push(
      'STEP-only packages with no 2D PDF should either attach a drawing or state a general tolerance such as ±0.005" or ISO 2768-m.',
    );
  } else if (hasExt(files, STEP_EXTS)) {
    passed.push("step_drawing_or_tolerance");
  }

  if (tolerance && isAmbiguousTolerance(tolerance)) {
    warnings.push(
      `"${tolerance}" does not name a number. ±0.015" and ±0.060" are both "standard" on some floors. State a concrete general tolerance.`,
    );
  } else if (tolerance) {
    passed.push("tolerance_specificity");
  }

  if (tolerance && tightTolerance(tolerance)) {
    warnings.push(
      "A tolerance tighter than 0.001 in / 0.025 mm drives setup and CMM inspection cost. Put the tight callout only on critical features on a 2D print.",
    );
  } else if (tolerance && /\d/.test(tolerance)) {
    passed.push("tolerance_cost");
  }

  const qtyValues = parseQuantities(quantity);
  const minQty = qtyValues.length ? Math.min(...qtyValues) : null;
  if (minQty != null && minQty >= 1 && minQty <= 5) {
    warnings.push(
      "Many US shops have $250–$1,000 minimum charges on runs of 1–5 pieces. Say whether this is a one-off prototype or has repeat or pilot potential.",
    );
  } else if (minQty != null) {
    passed.push("small_run");
  }

  if (!finish && looksMetal(material, process) && (material || process)) {
    warnings.push(
      "Finish is missing on a metal or machined part. State as-machined, bead blast + clear anodize, or the coating the print requires.",
    );
  } else if (finish) {
    passed.push("finish");
  }

  const status = bounce ? "will_likely_bounce" : needsInfo ? "needs_info" : "ready";
  return shopCheck ? { status, blockers, warnings, passed, shopCheck } : { status, blockers, warnings, passed };
}
