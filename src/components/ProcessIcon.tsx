import type { ProcessId } from "@/lib/catalog";

const PATHS: Record<ProcessId, string> = {
  "cnc-machining": "M4 14h8M6 10h4M8 4v12M14 6h6v8h-6z",
  "sheet-metal": "M4 8h16v3H4zM4 13h16v3H4z",
  "laser-cutting": "M5 19 19 5M8 5h3M5 8v3",
  "laser-marking": "M5 7h14v10H5zM8 12h8M8 15h5",
  waterjet: "M12 4v8M8 16c0 2 8 2 8 0M7 12h10",
  stamping: "M6 6h12v4H6zM9 10v8h6v-8",
  photochemical: "M5 7h14v10H5zM8 10h8M8 13h5",
  "metal-fabrication": "M4 16 10 6l4 6 6-4",
  "injection-molding": "M5 8h6v8H5zM11 10h8v4h-8",
  "urethane-casting": "M7 5h10l-2 14H9z",
  silicone: "M6 14c2-6 10-6 12 0M8 10c1-3 7-3 8 0",
  thermoforming: "M4 16c4-8 12-8 16 0M4 16h16",
  casting: "M8 5h8l2 6-6 8-6-8z",
  "3d-printing": "M6 16h12M8 16V8l4-3 4 3v8M8 11h8",
  anodizing: "M12 4v4M8 10h8v8H8z",
  woodworking: "M5 17 12 5l7 12H5z",
  ceramics: "M8 8h8l1 10H7zM9 8c0-3 6-3 6 0",
  "soft-goods": "M5 7h14v10H5zM5 10h14",
  pcb: "M5 5h14v14H5zM8 8h3v3H8zM13 13h3v3h-3z",
};

export function ProcessIcon({ id }: { id: ProcessId }) {
  return (
    <svg className="proc-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d={PATHS[id]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}
