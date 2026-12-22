import { shops } from "@/data/shops";
import { orderedProcesses, processMeta, type ProcessId, type Shop } from "./catalog";

export const COMPARE_PAGES = [
  {
    path: "/compare/sendcutsend-alternatives",
    title: "SendCutSend alternatives",
    label: "SendCutSend alternatives",
  },
  {
    path: "/compare/xometry-alternatives",
    title: "Xometry alternatives",
    label: "Xometry alternatives",
  },
] as const;

const SEND_PROCESSES: ProcessId[] = ["sheet-metal", "laser-cutting", "waterjet", "metal-fabrication", "stamping"];
const XOMETRY_PROCESSES: ProcessId[] = ["cnc-machining", "sheet-metal", "3d-printing", "injection-molding"];

function floorShops(list: Shop[] = shops): Shop[] {
  return list.filter((shop) => shop.kind === "floor");
}

function hasAny(shop: Shop, processes: ProcessId[]): boolean {
  return shop.processes.some((id) => processes.includes(id));
}

export function sendCutSendAlternatives(list: Shop[] = shops): Shop[] {
  return floorShops(list)
    .filter((shop) => shop.id !== "sendcutsend" && hasAny(shop, SEND_PROCESSES))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function xometryAlternatives(list: Shop[] = shops): Shop[] {
  return floorShops(list)
    .filter((shop) => hasAny(shop, XOMETRY_PROCESSES))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function capabilityLine(shop: Shop): string {
  const processes = orderedProcesses(shop.processes)
    .map((id) => processMeta(id).label)
    .join(", ");
  return shop.dfmSupport ? `${processes}. DFM listed.` : processes;
}

export function compareLinksForProcess(id: ProcessId): { href: string; label: string }[] {
  const links: { href: string; label: string }[] = [];
  if (SEND_PROCESSES.includes(id)) {
    links.push({ href: "/compare/sendcutsend-alternatives", label: "SendCutSend alternatives" });
  }
  if (XOMETRY_PROCESSES.includes(id)) {
    links.push({ href: "/compare/xometry-alternatives", label: "Xometry alternatives" });
  }
  return links;
}
