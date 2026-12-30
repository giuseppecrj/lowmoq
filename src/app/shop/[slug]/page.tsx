import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ClaimForm } from "@/components/ClaimForm";
import { OutboundLink } from "@/components/OutboundLink";
import { RfqMailto } from "@/components/RfqMailto";
import { CopyChecklist } from "@/components/CopyChecklist";
import { DispatchSignup } from "@/components/DispatchSignup";
import { RfqBuilder } from "@/components/RfqBuilder";
import { ShortlistButton } from "@/components/ShortlistButton";
import { JsonLd } from "@/components/JsonLd";
import { shops } from "@/data/shops";
import {
  agentOrderingLabel,
  agentQuotingLabel,
  buyerSummary,
  dfmCheckLabel,
  hasAgentReadiness,
  kindLabel,
  leadFacts,
  mcpAuthLabel,
  moqLabel,
  moqTier,
  orderedProcesses,
  orderTrackingLabel,
  placeLine,
  processMeta,
  prototypeLabel,
  quoteMethodLabel,
  regionMeta,
  shopPageCopy,
  verifiedLabel,
} from "@/lib/catalog";
import { shopIsClaimed } from "@/lib/claims";
import { breadcrumbJsonLd, shopJsonLd } from "@/lib/jsonld";
import { canonicalMalformedPath } from "@/lib/malformed-path";
import { pageMeta } from "@/lib/meta";
import { rfqChecklist } from "@/lib/rfq";

type Params = { slug: string };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = shops.find((item) => item.id === slug);
  if (!shop) return {};
  return pageMeta({ ...shopPageCopy(shop), path: `/shop/${shop.id}` });
}

export default async function ShopPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const malformed = canonicalMalformedPath(`/shop/${slug}`);
  if (malformed) permanentRedirect(malformed);
  const shop = shops.find((item) => item.id === slug);
  if (!shop) notFound();
  const claimed = await shopIsClaimed(shop.id);
  const tier = moqTier(shop.minMoq);
  const facts = leadFacts(shop.typicalLeadTime);
  return (
    <div className="page shop-page">
      <JsonLd data={shopJsonLd(shop)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: shop.name, path: `/shop/${shop.id}` },
        ])}
      />
      <header className="spec-sheet-head">
        <p className="kicker">
          {shop.code} · {placeLine(shop)}
        </p>
        <h1>{shop.name}</h1>
        <p className="lede">
          {kindLabel(shop)}
          {shop.region ? ` · ${regionMeta(shop.region).label}` : ""}
          {claimed ? " · Claimed" : ""}
        </p>
        <p className="spec-sheet-moq">{moqLabel(shop)}</p>
      </header>
      <nav className="landings" aria-label="This shop in the index">
        <Link href="/">Directory</Link>
        {shop.state ? <Link href={`/state/${shop.state.toLowerCase()}`}>{shop.state}</Link> : null}
        {shop.moqBasis === "published" ? <Link href={`/moq/${tier}`}>Published minimum {tier === "50-plus" ? "51+" : tier}</Link> : null}
        {orderedProcesses(shop.processes).map((id) => (
          <Link key={id} href={`/process/${id}`}>
            {processMeta(id).label}
          </Link>
        ))}
      </nav>
      <dl className="spec-ledger">
        <div className="spec-row">
          <dt>Processes</dt>
          <dd>{orderedProcesses(shop.processes).map((id) => processMeta(id).label).join(", ")}</dd>
        </div>
        <div className="spec-row">
          <dt>Materials</dt>
          <dd>{shop.materials.join(", ")}</dd>
        </div>
        <div className="spec-row">
          <dt>Location</dt>
          <dd>{placeLine(shop)}</dd>
        </div>
        <div className="spec-row">
          <dt>Minimum order</dt>
          <dd>{shop.moqBasis === "published" ? `Published minimum: ${shop.minMoq}` : "Not published. Ask the shop."}</dd>
        </div>
        <div className="spec-row">
          <dt>Prototypes</dt>
          <dd>{prototypeLabel(shop)}</dd>
        </div>
        <div className="spec-row">
          <dt>DFM</dt>
          <dd>{shop.dfmSupport ? "DFM feedback" : "Not listed"}</dd>
        </div>
        {facts.map((fact) => (
          <div className="spec-row" key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
        <div className="spec-row">
          <dt>Source checked</dt>
          <dd>{verifiedLabel(shop.lastVerified)}</dd>
        </div>
        {shop.sweetSpot ? (
          <div className="spec-row">
            <dt>Best fit</dt>
            <dd>{shop.sweetSpot}</dd>
          </div>
        ) : null}
        {shop.tolerance ? (
          <div className="spec-row">
            <dt>Tolerance</dt>
            <dd>{shop.tolerance}</dd>
          </div>
        ) : null}
        {shop.quoteMethod ? (
          <div className="spec-row">
            <dt>Quote intake</dt>
            <dd>{quoteMethodLabel(shop.quoteMethod)}</dd>
          </div>
        ) : null}
        {shop.acceptedFormats?.length ? (
          <div className="spec-row">
            <dt>Accepted files</dt>
            <dd>{shop.acceptedFormats.join(", ")}</dd>
          </div>
        ) : null}
        {shop.rfqEmail ? (
          <div className="spec-row">
            <dt>RFQ email</dt>
            <dd>{shop.rfqEmail}</dd>
          </div>
        ) : null}
      </dl>
      {hasAgentReadiness(shop) ? (
        <section className="agent-ready" aria-labelledby="agent-ready-heading">
          <h2 id="agent-ready-heading">Agent & DFM Readiness</h2>
          <dl className="spec-ledger">
            <div className="spec-row">
              <dt>MCP endpoint</dt>
              <dd>
                {shop.mcpUrl ? (
                  <span className="copy-url">
                    <code>{shop.mcpUrl}</code>
                    <CopyChecklist text={shop.mcpUrl} copyLabel="Copy MCP URL" quiet />
                  </span>
                ) : (
                  "No verified MCP"
                )}
              </dd>
            </div>
            {shop.mcpDocsUrl ? (
              <div className="spec-row">
                <dt>MCP docs</dt>
                <dd>
                  <a href={shop.mcpDocsUrl}>{shop.mcpDocsUrl}</a>
                </dd>
              </div>
            ) : null}
            <div className="spec-row">
              <dt>MCP auth</dt>
              <dd>{shop.mcpAuth ? mcpAuthLabel(shop.mcpAuth) : "Not recorded"}</dd>
            </div>
            <div className="spec-row">
              <dt>Agent quoting</dt>
              <dd>{shop.agentQuoting ? agentQuotingLabel(shop.agentQuoting) : "Not recorded"}</dd>
            </div>
            <div className="spec-row">
              <dt>Agent ordering</dt>
              <dd>{shop.agentOrdering ? agentOrderingLabel(shop.agentOrdering) : "Not recorded"}</dd>
            </div>
            <div className="spec-row">
              <dt>Order tracking</dt>
              <dd>{shop.orderTracking ? orderTrackingLabel(shop.orderTracking) : "Not recorded"}</dd>
            </div>
            {shop.llmsTxtUrl ? (
              <div className="spec-row">
                <dt>llms.txt</dt>
                <dd>
                  <a href={shop.llmsTxtUrl}>{shop.llmsTxtUrl}</a>
                </dd>
              </div>
            ) : null}
            <div className="spec-row">
              <dt>DFM check</dt>
              <dd>{shop.dfmCheck ? dfmCheckLabel(shop.dfmCheck) : "Not recorded"}</dd>
            </div>
            {shop.agentNote ? (
              <div className="spec-row">
                <dt>Note</dt>
                <dd>{shop.agentNote}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}
      <p className="notes">{buyerSummary(shop.notes, 600)}</p>
      <div className="shop-actions">
        <OutboundLink className="btn btn-signal" shopSlug={shop.id} href={shop.websiteUrl}>
          Visit shop website
        </OutboundLink>
        {shop.rfqEmail ? <RfqMailto className="btn" shop={shop} /> : null}
        <a className="btn" href="#request-quote">
          Request quote
        </a>
        <ShortlistButton shopId={shop.id} quiet />
        <ClaimForm shopId={shop.id} shopName={shop.name} quiet />
      </div>
      <p className="fine sourcing-line">
        Want a few alternatives to this shop? We&apos;ll find 3 to 5 US shops for your part.{" "}
        <Link href="/sourcing">Get a shortlist for $149</Link>.
      </p>
      <section id="request-quote">
        <h2>Request a quote</h2>
        <RfqBuilder shops={[shop]} catalog={shops} heading="" />
        <details className="rfq-details">
          <summary>RFQ checklist</summary>
          <pre className="checklist">{rfqChecklist(shop)}</pre>
          <CopyChecklist text={rfqChecklist(shop)} />
        </details>
      </section>
      <div style={{ marginTop: 22 }}>
        <DispatchSignup sourcePath={`/shop/${shop.id}`} />
      </div>
    </div>
  );
}
