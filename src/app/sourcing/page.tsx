import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SourcingForm } from "@/components/SourcingForm";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

const title = "We'll find US shops for your part. | LOWMOQ";
const description =
  "Tell us what you need made. We'll send you 3 to 5 US shops that fit, plus a quote request you can send them. $149 flat for one part.";

export const metadata: Metadata = pageMeta({ title, description, path: "/sourcing" });

export default function SourcingPage() {
  return (
    <div className="page sourcing-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "Sourcing shortlist", path: "/sourcing" },
        ])}
      />
      <div className="sourcing-layout">
        <div className="sourcing-copy">
          <header className="sourcing-head">
            <h1>We&apos;ll find US shops for your part.</h1>
            <p className="lede">
              Tell us what you need made. We&apos;ll send you 3 to 5 US shops that fit, plus a quote request you can send
              them. $149 flat for one part.
            </p>
          </header>
          <div className="sourcing-offer">
            <section>
              <h2>What you get</h2>
              <ul>
                <li>
                  3 to 5 US shops that fit your part, with each shop&apos;s published minimum, lead time, and how to
                  request a quote.
                </li>
                <li>One quote request written for your part.</li>
                <li>Notes on anything in your files that could slow down a quote.</li>
              </ul>
            </section>
            <section>
              <h2>How it works</h2>
              <p>
                Send the form below. If we can find at least 3 shops that fit, we&apos;ll email you a payment link. If we
                can&apos;t, you pay nothing. Your shortlist arrives by email within 2 business days of payment.
              </p>
            </section>
            <p className="fine sourcing-small">
              You contact and pay the shops directly. We don&apos;t collect or mark up quotes, and shops don&apos;t pay to
              be included. We may include shops that aren&apos;t in the directory. We can&apos;t take ITAR or
              export-controlled work.
            </p>
          </div>
        </div>
        <section className="sourcing-form-col" id="request">
          <h2>Request</h2>
          <SourcingForm />
        </section>
      </div>
    </div>
  );
}
