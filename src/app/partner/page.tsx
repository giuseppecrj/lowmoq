import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PartnerForm } from "@/components/PartnerForm";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

const title = "Reach buyers looking for the work your shop does. | LOWMOQ";
const description = "Request rates and availability for a Sponsored listing or a Dispatch sponsorship. Payment does not affect verification, published specs, or organic ranking.";

export const metadata: Metadata = pageMeta({ title, description, path: "/partner" });

export default function PartnerPage() {
  return (
    <div className="page shop-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "Partner", path: "/partner" },
        ])}
      />
      <header className="buyer-hero">
        <p className="kicker">LOWMOQ</p>
        <h1>Reach buyers looking for the work your shop does.</h1>
        <p className="lede">Two paid placements. Every paid placement is labeled Sponsored. Payment does not affect verification, published specs, or organic ranking.</p>
        <nav className="landings" aria-label="Site">
          <Link href="/">Directory</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/submit">Submit a shop</Link>
        </nav>
      </header>
      <section className="partner-offer">
        <p className="kicker">Sponsored</p>
        <h2>Featured listing</h2>
        <p>A pinned place on the process and state pages that match the shop. The row is labeled Sponsored. It does not add a verification mark, and it does not change the organic order of the directory.</p>
        <p>Example: a sheet-metal shop can ask to be pinned on the sheet-metal page and on its state page. Placement runs for one calendar month when a slot is open. Rates are quoted on request. No audience count is published yet.</p>
      </section>
      <section className="partner-offer">
        <p className="kicker">Sponsored</p>
        <h2>LOWMOQ Dispatch sponsorship</h2>
        <p>One sponsor slot in a weekly issue. The slot is labeled Sponsored. It is separate from the shop listings and from verification.</p>
        <p>One slot per issue, when the issue goes out. Cancellation is by email before that issue is sent. Rates and the next open date are quoted on request.</p>
      </section>
      <section className="partner-offer" id="verify">
        <h2>How we verify shops</h2>
        <p>A listing is added only after the shop’s own site is checked for process, location, and any published minimum or lead time. Unpublished minimums stay unpublished. Prototype availability is recorded separately and is not treated as a one-piece minimum. Payment does not change that check, the published spec, or the organic order.</p>
      </section>
      <p className="fine">Editorial independence: verification, published specifications, and organic ranking stay independent of payment. A shop is listed only after its own site is checked.</p>
      <PartnerForm />
    </div>
  );
}
