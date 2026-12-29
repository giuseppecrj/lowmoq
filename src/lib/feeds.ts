import { fieldNotes } from "@/data/field-notes";
import { shops } from "@/data/shops";
import { SITE_ORIGIN, orderedProcesses, processMeta, publishedMoq } from "./catalog";
import { publishedFindPages } from "./find";
import { shopCerts } from "./shops-api";
import { coveredProcessIds, coveredStateCodes } from "./site";

function xml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function llmsText(): string {
  const processes = coveredProcessIds()
    .map((id) => `- ${processMeta(id).label}: ${SITE_ORIGIN}/process/${id}`)
    .join("\n");
  const states = coveredStateCodes()
    .map((code) => `- ${code}: ${SITE_ORIGIN}/state/${code.toLowerCase()}`)
    .join("\n");
  const notes = fieldNotes.map((note) => `- ${note.title}: ${SITE_ORIGIN}/blog/${note.slug}`).join("\n");
  const finds = publishedFindPages()
    .map((page) => `- ${page.title}: ${SITE_ORIGIN}/find/${page.slug}`)
    .join("\n");
  const published = shops
    .filter((shop) => shop.moqBasis === "published")
    .sort((a, b) => a.minMoq - b.minMoq || a.name.localeCompare(b.name, "en"))
    .slice(0, 12)
    .map((shop) => {
      const processesLabel = orderedProcesses(shop.processes)
        .slice(0, 3)
        .map((id) => processMeta(id).label)
        .join(", ");
      return `- ${shop.name}, ${[shop.city, shop.state].filter(Boolean).join(", ") || "location not published"}. Published minimum ${shop.minMoq}. ${processesLabel}. ${SITE_ORIGIN}/shop/${shop.id}`;
    })
    .join("\n");
  const catalog = shops
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
    .map((shop) => `- ${shop.name}: ${SITE_ORIGIN}/shop/${shop.id}`)
    .join("\n");

  return `# LOWMOQ

> LOWMOQ is an agent-friendly US small-batch and low-MOQ manufacturing directory. Listings distinguish published minimum orders from unpublished minimums. Specifications come from supplier websites. Buyers should confirm pricing, production location, and delivery dates directly. Canonical site: ${SITE_ORIGIN}

## Agent access

- Guide: ${SITE_ORIGIN}/agents
- JSON list: ${SITE_ORIGIN}/api/shops
- JSON shop: ${SITE_ORIGIN}/api/shops/{slug}
- MCP: ${SITE_ORIGIN}/api/mcp
- MCP tools: search_shops, get_shop, draft_rfq, check_rfq
- OpenAPI: ${SITE_ORIGIN}/openapi.json
- OpenCode skill catalog: ${SITE_ORIGIN}/skills/index.json
- Full catalog: ${SITE_ORIGIN}/llms-full.txt
- Example: ${SITE_ORIGIN}/api/shops?process=cnc-machining&directOnly=true&maxMoq=10
- Example: ${SITE_ORIGIN}/api/shops?state=WI&cert=AS9100
- Example: ${SITE_ORIGIN}/api/shops?hasMcp=true
- Example: ${SITE_ORIGIN}/api/shops?dfmCheck=instant-automated
- Agent fields on shop records: mcpUrl, mcpDocsUrl, mcpAuth, agentQuoting, agentOrdering, orderTracking, llmsTxtUrl, dfmCheck, agentNote, hasMcp
- hasMcp=true keeps shops with a verified live MCP URL. Front Panel Express is not marked as having a verified MCP.

## Start here

- Directory: ${SITE_ORIGIN}/
- Blog: ${SITE_ORIGIN}/blog
- SendCutSend alternatives: ${SITE_ORIGIN}/compare/sendcutsend-alternatives
- Xometry alternatives: ${SITE_ORIGIN}/compare/xometry-alternatives
- Partner: ${SITE_ORIGIN}/partner
- Sourcing shortlist: ${SITE_ORIGIN}/sourcing — $149 flat, for one part. The buyer sends a request. We check fit first and email a payment link only if we can find at least 3 fitting US shops. If we can't, the buyer pays nothing.
- Submit a shop: ${SITE_ORIGIN}/submit
- Published minimum 1 to 10: ${SITE_ORIGIN}/moq/1-10
- Published minimum 11 to 50: ${SITE_ORIGIN}/moq/11-50
- Published minimum 51 or more: ${SITE_ORIGIN}/moq/50-plus

## Constraint pages

${finds}

## Processes

${processes}

## States

${states}

## Blog

${notes}

## Shops with the lowest published minimums

${published}

## Catalog index

${catalog}
`;
}

export function llmsFullText(): string {
  const rows = shops
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
    .map((shop) => {
      const processes = orderedProcesses(shop.processes)
        .map((id) => processMeta(id).label)
        .join(", ");
      const moq = publishedMoq(shop);
      const certs = shopCerts(shop);
      return [
        `## ${shop.name}`,
        "",
        `- Slug: ${shop.id}`,
        `- Place: ${[shop.city, shop.state].filter(Boolean).join(", ") || "not published"}`,
        `- Kind: ${shop.kind === "network" ? "manufacturing network" : "direct shop"}`,
        `- Processes: ${processes}`,
        `- Published MOQ: ${moq == null ? "unpublished" : String(moq)}`,
        `- Lead time: ${shop.typicalLeadTime}`,
        `- Certifications claimed: ${certs.length ? certs.join(", ") : "none recorded"}`,
        `- RFQ email: ${shop.rfqEmail ?? "none recorded"}`,
        `- Accepted files: ${shop.acceptedFormats?.length ? shop.acceptedFormats.join(", ") : "none recorded"}`,
        `- Quote intake: ${shop.quoteMethod ?? "none recorded"}`,
        `- MCP URL: ${shop.mcpUrl ?? "none recorded"}`,
        `- MCP docs: ${shop.mcpDocsUrl ?? "none recorded"}`,
        `- MCP auth: ${shop.mcpAuth ?? "none recorded"}`,
        `- Agent quoting: ${shop.agentQuoting ?? "none recorded"}`,
        `- Agent ordering: ${shop.agentOrdering ?? "none recorded"}`,
        `- Order tracking: ${shop.orderTracking ?? "none recorded"}`,
        `- llms.txt: ${shop.llmsTxtUrl ?? "none recorded"}`,
        `- DFM check: ${shop.dfmCheck ?? "none recorded"}`,
        `- Agent note: ${shop.agentNote ?? "none recorded"}`,
        `- URL: ${SITE_ORIGIN}/shop/${shop.id}`,
      ].join("\n");
    })
    .join("\n\n");

  return `# LOWMOQ full catalog

> ${shops.length} verified US listings. Published MOQ is the number the shop printed. "unpublished" means the shop did not print a piece floor. Certifications are claims recorded from the shop site, not an audit. Source: ${SITE_ORIGIN}

OpenCode skill catalog: ${SITE_ORIGIN}/skills/index.json

${rows}
`;
}

export function rssXml(): string {
  const items = fieldNotes
    .map((note) => {
      const url = `${SITE_ORIGIN}/blog/${note.slug}`;
      return `    <item>
      <title>${xml(note.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(`${note.published}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${xml(note.dek)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>LOWMOQ Blog</title>
    <link>${SITE_ORIGIN}/blog</link>
    <description>Small-batch US manufacturing guides, shop teardowns, and buyer notes.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;
}
