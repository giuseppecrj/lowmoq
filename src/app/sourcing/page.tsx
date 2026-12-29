import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SourcingForm } from "@/components/SourcingForm";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

const title = "$149 sourcing shortlist | LOWMOQ";
const description =
  "$149 flat, for one part. Send a request. We check fit first and email a payment link only if we can find at least 3 fitting US shops.";

export const metadata: Metadata = pageMeta({ title, description, path: "/sourcing" });

export default function SourcingPage() {
  return (
    <div className="page shop-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "Sourcing shortlist", path: "/sourcing" },
        ])}
      />
      <header className="buyer-hero">
        <p className="kicker">LOWMOQ</p>
        <h1>$149 sourcing shortlist</h1>
        <p className="lede">$149 flat, for one part.</p>
        <nav className="landings" aria-label="Site">
          <Link href="/">Directory</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/submit">Submit a shop</Link>
        </nav>
      </header>
      <section className="partner-offer">
        <h2>What you get</h2>
        <p>
          The buyer gets 3 to 5 US shops that fit the part, each with its published minimum, quote method, lead time, and
          contact where the shop publishes them; one RFQ draft written for the part; and notes on anything in the files
          that would slow a quote down.
        </p>
        <p>The shortlist is not limited to shops already in the directory.</p>
      </section>
      <section className="partner-offer">
        <h2>How payment works</h2>
        <p>
          No payment on the site. The buyer sends a request. We check fit first and email a payment link only if we can
          find at least 3 fitting shops. If we can&apos;t, the buyer pays nothing.
        </p>
        <p>Delivered by email within 2 business days of payment.</p>
      </section>
      <section className="partner-offer">
        <h2>Shops</h2>
        <p>
          The buyer contacts and pays shops directly. We don&apos;t collect quotes or mark them up, and shops don&apos;t
          pay to be on a shortlist.
        </p>
      </section>
      <section className="partner-offer">
        <h2>What we cannot take</h2>
        <p>We can&apos;t take ITAR or export-controlled work.</p>
      </section>
      <section className="partner-offer" id="request">
        <h2>Request</h2>
        <p>Send the part. Nothing is charged on this page.</p>
        <SourcingForm />
      </section>
      <p className="fine" style={{ marginTop: 16 }}>
        <Link href="/">Back to the directory</Link>
      </p>
    </div>
  );
}
