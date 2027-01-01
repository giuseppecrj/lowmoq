import { shops } from "@/data/shops";
import type { Shop } from "./catalog";

export type FindPage = {
  slug: string;
  title: string;
  description: string;
  lede: string;
  guidance: string[];
  faqs: { question: string; answer: string }[];
  match: (shop: Shop) => boolean;
};

function floor(shop: Shop): boolean {
  return shop.kind === "floor";
}

function publishedAtMost(shop: Shop, max: number): boolean {
  return shop.moqBasis === "published" && shop.minMoq <= max;
}

const PAGES: FindPage[] = [
  {
    slug: "itar-low-moq-cnc",
    title: "ITAR-registered US CNC shops",
    description:
      "US CNC shops in the LOWMOQ catalog whose own notes claim ITAR registration. Confirm the registration with the shop before you send controlled data.",
    lede: "CNC floors whose catalog notes say ITAR registration is claimed. This is not a government registry.",
    guidance: [
      "ITAR is taken only from the shop note already checked against that shop’s site. A missing claim is not evidence the shop is unregistered.",
      "Send controlled drawings only after the shop confirms it can accept them.",
    ],
    faqs: [
      {
        question: "Does this page certify ITAR registration?",
        answer:
          "No. It lists catalog shops whose checked notes say ITAR is claimed. Confirm the registration and the data rules with the shop.",
      },
      {
        question: "Why might a CNC shop be missing?",
        answer:
          "A shop is listed only when the catalog note records an ITAR claim and the shop lists CNC machining. Shops without that note stay off this page.",
      },
    ],
    match: (shop) => floor(shop) && shop.processes.includes("cnc-machining") && /\bITAR\b/i.test(shop.notes),
  },
  {
    slug: "no-minimum-us-pcb-assembly",
    title: "US PCB assembly with a published one-piece minimum",
    description:
      "US PCB assembly shops in the LOWMOQ catalog that publish a minimum of one or print that the prototyping tier has no minimum.",
    lede: "Assembly shops that published a one-piece floor, or printed that the prototype tier has no minimum. An unpublished minimum is not treated as no minimum.",
    guidance: [
      "Bare-board fabrication and assembly are different jobs. Read the shop note before you assume both happen on one floor.",
      "A classified minimum means the shop did not publish a piece floor. Those rows stay off this page.",
    ],
    faqs: [
      {
        question: "Why are some PCB shops missing?",
        answer:
          "This page keeps assembly shops that published a minimum of one, or printed no minimum on the prototype tier. A shop that never published a floor is not listed as having no minimum.",
      },
      {
        question: "Are manufacturing networks included?",
        answer: "No. This page lists floor shops only.",
      },
    ],
    match: (shop) =>
      floor(shop) &&
      shop.processes.includes("pcb") &&
      /assembl/i.test(shop.notes) &&
      (publishedAtMost(shop, 1) || /no minimums/i.test(shop.notes)),
  },
  {
    slug: "prototype-sheet-metal-under-50",
    title: "US sheet metal shops serving 50 pieces or fewer",
    description:
      "US sheet metal shops in the LOWMOQ catalog that publish a minimum order of 50 or fewer. Unpublished minimums are not treated as a 50-piece floor.",
    lede: "Sheet-metal floors with a published minimum of 50 or fewer. Confirm the current floor on the quote.",
    guidance: [
      "The quantity filter uses the published minimum only. A shop that never printed a floor is not assumed to take a 50-piece order.",
      "Bending, hardware, and finish are separate from the blank. Ask which of those the shop does in house.",
    ],
    faqs: [
      {
        question: "Does a missing minimum count as serving 50 pieces?",
        answer:
          "No. This page lists shops that published a minimum of 50 or fewer. An unpublished minimum stays unpublished.",
      },
      {
        question: "Are laser-only portals included?",
        answer:
          "A shop is included when it lists sheet metal and publishes a minimum of 50 or fewer. Open the shop page for bending, welding, and lead time.",
      },
    ],
    match: (shop) => floor(shop) && shop.processes.includes("sheet-metal") && publishedAtMost(shop, 50),
  },
  {
    slug: "short-run-us-injection-molding",
    title: "US injection molding shops for short runs",
    description:
      "US injection molding and tooling shops in the LOWMOQ catalog that publish a minimum of 50 or fewer, or that publish prototype work.",
    lede: "Injection floors that publish a minimum of 50 or fewer, or that publish prototype work. High-volume rows that do not publish that work stay off.",
    guidance: [
      "A short run still needs a tool unless the shop says otherwise. Ask who owns the mold and whether it can leave the plant.",
      "Piece minimum and tool charge are separate. Get both in the quote.",
    ],
    faqs: [
      {
        question: "Which molders are left off?",
        answer:
          "Shops that publish a minimum of 100 or more, and shops whose notes describe high-volume production without a prototype offer, are left off this page.",
      },
      {
        question: "Does a prototype flag mean a one-piece minimum?",
        answer:
          "No. Prototype availability is separate from a published minimum. If the minimum was not published, the shop page says so.",
      },
    ],
    match: (shop) => {
      if (!floor(shop) || !shop.processes.includes("injection-molding")) return false;
      if (shop.moqBasis === "published" && shop.minMoq >= 100) return false;
      if (/high-volume production/i.test(shop.notes) && !shop.acceptsOneOffPrototypes) return false;
      return publishedAtMost(shop, 50) || shop.acceptsOneOffPrototypes;
    },
  },
  {
    slug: "small-batch-3d-printing-usa",
    title: "US 3D printing shops for small batches",
    description:
      "US additive shops in the LOWMOQ catalog that list 3D printing. Published minimums stay separate from shops that have not printed a floor.",
    lede: "US floor shops that list 3D printing. Use the shop page for the published minimum, materials, and lead time.",
    guidance: [
      "Name the process, material, and which dimensions are critical. As-printed tolerance is not a machined tolerance.",
      "A published minimum of 1 is a printed floor. An unpublished minimum is not a one-piece promise.",
    ],
    faqs: [
      {
        question: "Are manufacturing networks on this page?",
        answer: "No. This page lists US floor shops that include 3D printing.",
      },
      {
        question: "Does every shop here publish a one-piece minimum?",
        answer:
          "No. Some publish a minimum. Others have not printed one. The shop card shows which case applies.",
      },
    ],
    match: (shop) => floor(shop) && shop.processes.includes("3d-printing"),
  },
  {
    slug: "as9100-low-moq-machining",
    title: "AS9100-certified US machining shops",
    description:
      "US shops in the LOWMOQ catalog whose notes claim AS9100 and that list CNC machining. Confirm the certificate with the shop.",
    lede: "Machining floors whose catalog notes say AS9100 is claimed. This page does not audit the certificate.",
    guidance: [
      "AS9100 is listed only when the checked shop note says it is claimed. Ask for the current certificate before you rely on it.",
      "Low MOQ here means the shop is in this small-batch index. Read the published minimum on the shop card.",
    ],
    faqs: [
      {
        question: "Does this page certify AS9100?",
        answer: "No. It lists shops whose checked notes say AS9100 is claimed. Confirm the certificate with the shop.",
      },
      {
        question: "Why might a machine shop be missing?",
        answer: "A shop is listed only when the catalog note records an AS9100 claim and the shop lists CNC machining.",
      },
    ],
    match: (shop) => floor(shop) && shop.processes.includes("cnc-machining") && /AS9100/i.test(shop.notes),
  },
  {
    slug: "low-moq-us-laser-marking",
    title: "US laser marking shops with a published low minimum",
    description:
      "US laser marking and engraving shops in the LOWMOQ catalog that publish a minimum of 10 or fewer. Unpublished minimums stay off this page.",
    lede: "Laser-marking floors with a published minimum of 10 or fewer. Confirm the current floor, any dollar minimum, and the mark spec on the quote.",
    guidance: [
      "A published piece floor is separate from a dollar project minimum. Read the shop note for both.",
      "Name the substrate, finish, mark content, and whether the part is flat, curved, or a tube.",
    ],
    faqs: [
      {
        question: "Does a missing minimum count as a low minimum?",
        answer:
          "No. This page lists shops that published a minimum of 10 or fewer. An unpublished minimum stays unpublished.",
      },
      {
        question: "Are laser-cutting shops included?",
        answer:
          "Only when the shop also lists laser marking. Cutting and marking are separate processes on this index.",
      },
    ],
    match: (shop) => floor(shop) && shop.processes.includes("laser-marking") && publishedAtMost(shop, 10),
  },
];

export function findShops(page: FindPage, list: Shop[] = shops): Shop[] {
  return list.filter(page.match).sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function publishedFindPages(list: Shop[] = shops): FindPage[] {
  return PAGES.filter((page) => findShops(page, list).length >= 3);
}

export function findPageBySlug(slug: string, list: Shop[] = shops): FindPage | undefined {
  return publishedFindPages(list).find((page) => page.slug === slug);
}
