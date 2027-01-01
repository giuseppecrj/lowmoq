import { orderedProcesses, placeLine, processMeta, type ProcessId, type Shop } from "./catalog";

const PROCESS_LINES: Record<ProcessId, string[]> = {
  "cnc-machining": [
    "CNC: name the datum scheme and which faces may be cut.",
    "CNC: call threads by standard and depth. Say if a form tap is acceptable.",
    "CNC: specify the alloy and temper, not only the metal family.",
    "CNC: give Ra only where a seal or a cosmetic face depends on it.",
  ],
  "sheet-metal": [
    "Sheet: alloy, temper, and thickness.",
    "Sheet: inside bend radius, and grain direction if a face is seen.",
    "Sheet: hardware called out on the flat pattern.",
    "Sheet: say whether the file is a formed model or a flat.",
  ],
  "laser-cutting": [
    "Laser: one DXF or STEP body per part, with thickness and alloy.",
    "Laser: flag holes that are small relative to thickness. They may be drilled.",
    "Laser: say whether tabs or micro-joints are acceptable.",
  ],
  "laser-marking": [
    "Mark: name the substrate, finish, and whether the mark is a serial, logo, or data matrix.",
    "Mark: say if the part is flat, curved, or a tube, and which face takes the mark.",
    "Mark: send vector artwork and the quantity, plus a sample if the shop tests a first piece.",
  ],
  waterjet: [
    "Waterjet: material and thickness, and which edges cannot accept taper.",
    "Waterjet: call out composites, rubber, or anything that cannot take heat.",
  ],
  stamping: [
    "Stamping: thickness, temper, and which side the burr may fall on.",
    "Stamping: this-run quantity and the annual quantity, separately.",
    "Stamping: say whether a tool already exists.",
  ],
  photochemical: [
    "Etch: alloy and thickness, half-etch or bend lines, and the smallest hole.",
    "Etch: the minimum feature is usually near the material thickness. Ask before you depend on a hairline slot.",
  ],
  "metal-fabrication": [
    "Fab: weld spec, or state that the part must not be welded.",
    "Fab: loose parts or a welded assembly, and the finish after welding.",
  ],
  "injection-molding": [
    "Molding: resin grade and color, or a chip to match.",
    "Molding: this-run quantity and annual volume, separately.",
    "Molding: faces where a gate or ejector is forbidden.",
    "Molding: texture, draft, who owns the tool, and steel versus aluminum.",
  ],
  "urethane-casting": [
    "Urethane: the production resin you want to mimic, plus durometer and color.",
    "Urethane: quantity against silicone tool life. Many tools are spent around 20–25 shots.",
    "Urethane: say whether you will supply the master pattern.",
  ],
  silicone: [
    "Silicone: durometer and form (solid, sponge, foam, or LSR).",
    "Silicone: the environment (heat, fuel, outdoor, medical) and whether it needs adhesive.",
    "Silicone: compression set if the part is a seal.",
  ],
  thermoforming: [
    "Thermoform: sheet resin, gauge, and which side carries the texture.",
    "Thermoform: undercuts, and whether a split tool is acceptable.",
    "Thermoform: prototype quantity versus the production band.",
  ],
  "3d-printing": [
    "Print: name the process (MJF, SLS, SLA, FDM, metal) or ask the shop to choose.",
    "Print: orientation if one face must be clean, and any seal, dye, or vapor smooth.",
    "Print: which dimensions are critical against as-printed tolerance.",
  ],
  anodizing: [
    "Anodize: alloy, Type II or Type III, color, and threads or faces to mask.",
    "Anodize: whether a rack hole is allowed, and the growth you can accept.",
  ],
  woodworking: [
    "Wood: species, solid or veneer, and grain direction.",
    "Wood: finish sheen and whether you need a sample before the run.",
    "Wood: hardware, and whether the shop ships only or also installs.",
  ],
  casting: [
    "Casting: alloy and the route (investment, sand, plaster, or die).",
    "Casting: machining allowance, and which faces are finished after the pour.",
    "Casting: prototype quantity versus the production lot.",
  ],
  pcb: [
    "PCB: layer count, thickness, and copper weight.",
    "PCB: surface finish, and whether this order is fabrication, assembly, or both.",
    "PCB: Gerber or ODB++ files, plus a BOM if parts are placed.",
  ],
  "soft-goods": [
    "Soft goods: a tech pack or an approved sample, and the size run.",
    "Soft goods: who supplies the material, and the quantity per style.",
    "Soft goods: say whether the run stays in the US shop.",
  ],
  ceramics: [
    "Ceramics: the body and the glaze.",
    "Ceramics: a drawing or a sample, and whether this is one piece or a run.",
  ],
};

export function rfqChecklist(shop: Shop): string {
  const lines = [
    "LOWMOQ RFQ CHECKLIST",
    `Shop: ${shop.name}`,
    `Place: ${placeLine(shop)}`,
    shop.address ? `Address: ${shop.address}` : "",
    `Site: ${shop.websiteUrl}`,
    "Source checked: 18 Dec 2026. Published claims, not a measured audit.",
    "",
    "Send with the RFQ",
    "Part name, revision, and one unit system (inch or mm).",
    shop.processes.includes("soft-goods")
      ? "Tech pack, size breakdown, and fabric specifications."
      : shop.processes.includes("pcb")
        ? "Gerber or ODB++ files, board specifications, and a BOM if parts are placed."
        : "STEP model and a PDF drawing. Dimension the features that matter.",
    `Materials they publish: ${shop.materials.join("; ")}.`,
    shop.tolerance ? `Published tolerance note: ${shop.tolerance}.` : "Ask which tolerance is realistic before you block the stack on a tight number.",
    shop.moqBasis === "published"
      ? `Published minimum order: ${shop.minMoq}. State the quantity you need now and any follow-on quantity.`
      : "Minimum order: not published. Ask the shop to confirm it.",
    `Need-by date. Published lead: ${shop.typicalLeadTime}.`,
    "Inspection level: visual, critical dimensions, or a formal report.",
    "Ship-to address, and whether pickup is useful.",
  ].filter((line) => line !== "");

  const processLines = orderedProcesses(shop.processes).flatMap((id) => [
    "",
    processMeta(id).label,
    ...PROCESS_LINES[id],
  ]);

  const extras = [
    "",
    "This shop",
    ...(shop.rfqExtra ?? []),
    shop.kind === "network"
      ? "Ask which country and which shop will make the part. This listing is a network, not one floor."
      : "",
    shop.dfmSupport
      ? "Ask for DFM notes before programming or tooling starts. They publish design support."
      : "A DFM review was not established for this listing. Ask who will read the model.",
    shop.acceptsOneOffPrototypes ? "Prototypes: the shop says prototype work is available. That is not a published one-piece minimum." : "",
    shop.moqBasis === "classified" ? "Minimum order was not published. Confirm it on the quote." : "",
  ].filter((line) => line !== "");

  return [...lines, ...processLines, ...extras].join("\n");
}
