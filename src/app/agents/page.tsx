import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { shops } from "@/data/shops";
import { SITE_ORIGIN } from "@/lib/catalog";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { REPO_URL } from "@/lib/site";

const title = "LOWMOQ for AI Agents — Zero-Auth US Low-MOQ Manufacturing API & llms.txt";
const description =
  "Read the LOWMOQ catalog of US small-batch manufacturers with a zero-auth JSON API, OpenAPI 3.1, llms.txt, and llms-full.txt. Published minimums stay separate from unpublished ones.";

const faqs = [
  {
    question: "Does the shop API need a key?",
    answer: "No. GET /api/shops, GET /api/shops/{slug}, and POST /api/mcp are public and read-only. Write endpoints stay closed.",
  },
  {
    question: "How should an agent treat an unpublished minimum?",
    answer:
      "publishedMoq is null when the shop did not print a piece floor. Do not treat that as a minimum of one. Ask the shop.",
  },
  {
    question: "Where is the full catalog in one file?",
    answer: "GET /llms-full.txt returns every verified listing with processes, state, published MOQ or unpublished, lead time, claimed certifications, and the shop URL.",
  },
];

export const metadata: Metadata = pageMeta({ title, description, path: "/agents" });

export default function AgentsPage() {
  return (
    <div className="page shop-page agents-page">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebAPI",
          name: "LOWMOQ shop directory API",
          description,
          url: `${SITE_ORIGIN}/api/shops`,
          documentation: `${SITE_ORIGIN}/openapi.json`,
          provider: { "@type": "Organization", name: "LOWMOQ", url: `${SITE_ORIGIN}/` },
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "For agents", path: "/agents" },
        ])}
      />
      <JsonLd data={faqJsonLd(faqs)} />
      <header className="spec-sheet-head">
        <p className="kicker">Agents</p>
        <h1>LOWMOQ for agents</h1>
        <p className="lede">Zero-auth catalog API, MCP, OpenAPI, llms.txt, and an OpenCode skill for {shops.length} verified listings.</p>
      </header>
      <nav className="landings" aria-label="Agent files">
        <Link href="/llms.txt">llms.txt</Link>
        <Link href="/llms-full.txt">llms-full.txt</Link>
        <Link href="/openapi.json">openapi.json</Link>
        <Link href="/api/shops">/api/shops</Link>
        <Link href="/api/mcp">/api/mcp</Link>
        <a href="/skills/index.json">/skills/index.json</a>
      </nav>
      <article className="note-body">
        <h2>Query the catalog</h2>
        <p>The list endpoint accepts process, state, maxMoq, cert, directOnly, q, hasMcp, and dfmCheck. maxMoq keeps shops whose published minimum is at or below that number. Unpublished minimums drop out of that filter. hasMcp=true keeps shops with a verified live MCP URL. dfmCheck matches instant-automated, cad-plugin, pre-cut-human, or unknown.</p>
        <pre className="checklist">{`curl -s "${SITE_ORIGIN}/api/shops?process=cnc-machining&directOnly=true&maxMoq=10"
curl -s "${SITE_ORIGIN}/api/shops?hasMcp=true"
curl -s "${SITE_ORIGIN}/api/shops?dfmCheck=instant-automated"
curl -s "${SITE_ORIGIN}/api/shops/partsbadger"
curl -s "${SITE_ORIGIN}/openapi.json"
curl -s "${SITE_ORIGIN}/llms-full.txt"`}</pre>
        <h2>MCP</h2>
        <p>POST {SITE_ORIGIN}/api/mcp is a read-only Streamable HTTP endpoint. Tools are search_shops, get_shop, draft_rfq, and check_rfq. A browser GET of /api/mcp redirects to this page. Shop records include rfqEmail, acceptedFormats, quoteMethod, and agent-readiness fields (mcpUrl, mcpDocsUrl, mcpAuth, agentQuoting, agentOrdering, orderTracking, llmsTxtUrl, dfmCheck, agentNote, hasMcp) when those were verified. search_shops accepts hasMcp and dfmCheck. They use the same catalog filter as /api/shops.</p>
        <p>check_rfq is a local pre-flight: mesh-only files, missing 2D drawings, vague materials, ASAP dates, missing quantity, tight tolerances, small-run minimums, and a shop’s verified acceptedFormats.</p>
        <pre className="checklist">{`curl -s "${SITE_ORIGIN}/api/mcp" \\
  -H "content-type: application/json" \\
  -H "accept: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

{
  "mcpServers": {
    "lowmoq": {
      "url": "${SITE_ORIGIN}/api/mcp"
    }
  }
}`}</pre>
        <h2>OpenCode & Agent Skill</h2>
        <p>Hardware agents can load the lowmoq skill from the remote catalog or install it from GitHub. The skill pre-flights the repo, matches live US direct floors, and writes a dry-run <code>rfq/&lt;shop&gt;/</code> bundle. It never sends email, submits a form, or places an order.</p>
        <pre className="checklist">{`{ "skills": ["${SITE_ORIGIN}/skills/"] }

npx skills add giuseppecrj/lowmoq -a opencode`}</pre>
        <p>Workflow: repo pre-flight gate, live US direct-floor match, then a dry-run <code>rfq/&lt;shop&gt;/</code> bundle for a human to review and send.</p>
        <p className="fine" style={{ marginTop: 12 }}>
          Source and catalog corrections: <a href={REPO_URL}>GitHub</a>. Pull requests are welcome.
        </p>
        <h2>Questions</h2>
        {faqs.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </article>
      <p className="fine" style={{ marginTop: 16 }}>
        <Link href="/">Back to directory</Link>
      </p>
    </div>
  );
}
