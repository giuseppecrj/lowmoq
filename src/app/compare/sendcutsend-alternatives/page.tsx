import type { Metadata } from "next";
import Link from "next/link";
import { CompareShops } from "@/components/CompareShops";
import { JsonLd } from "@/components/JsonLd";
import { shops } from "@/data/shops";
import { sendCutSendAlternatives } from "@/lib/compare";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

const title = "SendCutSend alternatives — US sheet metal and fabrication shops | LOWMOQ";
const description =
  "US sheet metal, laser, bending, welding, and fabrication shops for custom bends, tube work, and direct shop DFM beyond instant flat-part cutting. Compare published minimums and lead times from the LOWMOQ catalog.";

const faqs = [
  {
    question: "When is SendCutSend still the right pick?",
    answer:
      "SendCutSend is still the right pick for a flat or simply bent sheet part that fits its published materials, with a no-minimum order and a day-scale cutting lead. The catalog row lists laser and routing at about 1–3 business days, waterjet at 2–4, and bending as a 1–2 day add-on. Automatic file checks are the DFM on that line.",
  },
  {
    question: "When does a direct fabrication shop win?",
    answer:
      "A direct shop wins when the part needs welding, tube work, a formed assembly, or a person to review the print. SendCutSend publishes bending. Welding and tube laser are not on that catalog row. Approved Sheet Metal, Meer Precision, Mack Molding, OSH Cut, and FoxFab publish bending, welding, tube, or brake work on their own sites.",
  },
  {
    question: "Are these shops manufacturing networks?",
    answer:
      "No. This page lists US floor shops from the LOWMOQ catalog. A manufacturing network routes the job to a partner. Those rows stay off this list.",
  },
  {
    question: "What does a missing minimum mean?",
    answer:
      "A missing minimum means the shop did not publish a piece floor. It is not a one-piece minimum. Confirm the floor with the shop before you treat the listing as a prototype quote.",
  },
];

export const metadata: Metadata = pageMeta({
  title,
  description,
  path: "/compare/sendcutsend-alternatives",
});

export default function SendCutSendAlternativesPage() {
  const rows = sendCutSendAlternatives();
  const send = shops.find((shop) => shop.id === "sendcutsend");
  return (
    <div className="page compare-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "SendCutSend alternatives", path: "/compare/sendcutsend-alternatives" },
        ])}
      />
      <JsonLd data={faqJsonLd(faqs)} />
      <header className="titleblock">
        <div className="tb-title">
          <p className="kicker">Compare</p>
          <h1>SendCutSend alternatives</h1>
          <p className="lede">
            Direct US sheet metal, laser, bending, and fabrication shops for custom bends, welding, tube work, or a shop that will talk through the print.
          </p>
        </div>
        <div className="tb-meta">
          <div>
            <span className="tb-k">Shops</span>
            <span className="tb-v">{String(rows.length).padStart(2, "0")}</span>
          </div>
          <div>
            <span className="tb-k">Index</span>
            <span className="tb-v">{String(shops.length).padStart(2, "0")}</span>
          </div>
        </div>
      </header>
      <nav className="landings" aria-label="Related pages">
        <Link href="/">Directory</Link>
        <Link href="/shop/sendcutsend">SendCutSend</Link>
        <Link href="/process/sheet-metal">Sheet metal</Link>
        <Link href="/process/laser-cutting">Laser cutting</Link>
        <Link href="/process/metal-fabrication">Metal fabrication</Link>
        <Link href="/compare/xometry-alternatives">Xometry alternatives</Link>
        <Link href="/blog/5052-vs-6061-vs-7075-press-brake">5052 vs 6061 vs 7075</Link>
      </nav>
      <article className="note-body">
        <section>
          <h2>When SendCutSend is still the right pick</h2>
          <p>
            {send
              ? `${send.name} in ${send.city}, ${send.state} is a floor shop in this index, not a broker. The listing publishes no minimum, laser and routing in about 1–3 business days, waterjet in 2–4, and bending as a 1–2 day add-on. Use it when the part is a cut or simply bent sheet that fits the published materials and design rules.`
              : "Use SendCutSend when the part is a cut or simply bent sheet that fits its published materials and design rules."}
          </p>
        </section>
        <section>
          <h2>When a direct shop wins</h2>
          <p>
            A direct shop wins when the job needs welding, tube or forming beyond a published bend add-on, an architectural fabrication schedule, or a person to mark up the print. The list below is the live catalog: published minimums stay separate from shops that have not printed a floor. Shortlist a row to build an RFQ from the directory.
          </p>
        </section>
      </article>
      <CompareShops rows={rows} caption="US fabrication shops" />
      <section className="note-body">
        <h2>Questions</h2>
        {faqs.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>
      <p className="fine" style={{ marginTop: 16 }}>
        Specs come from each shop’s own site. Confirm price, process, and ship date with the shop.{" "}
        <Link href="/">Back to directory</Link>
      </p>
    </div>
  );
}
