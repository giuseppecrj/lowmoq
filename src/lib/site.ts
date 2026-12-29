import { fieldNotes } from "@/data/field-notes";
import { shops } from "@/data/shops";
import { COMPARE_PAGES } from "./compare";
import { publishedFindPages } from "./find";
import {
  MOQ_TIERS,
  PROCESSES,
  SITE_ORIGIN,
  moqTier,
  type MoqTierId,
  type ProcessId,
  type Shop,
} from "./catalog";

export const REPO_URL = "https://github.com/giuseppecrj/lowmoq";

/** Path only: drop query strings such as `?view=ledger` so they are not indexed as separate URLs. */
export function canonicalPath(path: string): string {
  const raw = path.trim() || "/";
  const url = new URL(raw, SITE_ORIGIN);
  let pathname = url.pathname || "/";
  if (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1);
  return pathname;
}

export function absoluteUrl(path: string): string {
  const pathname = canonicalPath(path);
  if (pathname === "/") return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${pathname}`;
}

export function shopPath(id: string): string {
  return `/shop/${id}`;
}

export function coveredProcessIds(list: Shop[] = shops): ProcessId[] {
  const have = new Set(list.flatMap((shop) => shop.processes));
  return PROCESSES.map((item) => item.id).filter((id) => have.has(id));
}

export function coveredStateCodes(list: Shop[] = shops): string[] {
  return [...new Set(list.map((shop) => shop.state).filter(Boolean))].sort();
}

export function shopsForProcess(id: ProcessId, list: Shop[] = shops): Shop[] {
  return list.filter((shop) => shop.processes.includes(id));
}

export function shopsForState(code: string, list: Shop[] = shops): Shop[] {
  return list.filter((shop) => shop.state === code);
}

export function shopsForMoq(id: MoqTierId, list: Shop[] = shops): Shop[] {
  return list.filter((shop) => shop.moqBasis === "published" && moqTier(shop.minMoq) === id);
}

export function publicPaths(list: Shop[] = shops): string[] {
  return [
    "/",
    "/submit",
    "/partner",
    "/sourcing",
    "/blog",
    "/agents",
    ...publishedFindPages(list).map((page) => `/find/${page.slug}`),
    ...COMPARE_PAGES.map((page) => page.path),
    ...fieldNotes.map((note) => `/blog/${note.slug}`),
    ...list.map((shop) => shopPath(shop.id)),
    ...coveredProcessIds(list).map((id) => `/process/${id}`),
    ...coveredStateCodes(list).map((code) => `/state/${code.toLowerCase()}`),
    ...MOQ_TIERS.map((tier) => `/moq/${tier.id}`),
  ];
}
