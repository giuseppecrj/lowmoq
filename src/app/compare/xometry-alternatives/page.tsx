import type { Metadata } from "next";
import Link from "next/link";
import { CompareShops } from "@/components/CompareShops";
import { JsonLd } from "@/components/JsonLd";
import { shops } from "@/data/shops";
import { xometryAlternatives } from "@/lib/compare";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

const title = "Xometry alternatives — direct US CNC, sheet metal, and molding shops | LOWMOQ";
const description =
  "Direct US CNC machining, sheet metal, 3D printing, and injection molding shops for builders who want to talk to the shop, hold drawing tolerances, and skip a broker layer. Compare published minimums from the LOWMOQ catalog.";

const faqs = [
  {
    question: "When does a manufacturing network still work?",
    answer:
      "A network still works when you want one upload, an instant price, and you will confirm which country makes the part. Xometry is listed here as a network, not a factory floor. The catalog note says a quote is routed to a partner and the network is global, so the ship-from country belongs in the quote before you award it.",
  },
  {
    question: "When does a direct shop win?",
    answer:
      "A direct shop wins when you need to talk to the people running the machine, and when the drawing, not a portal dropdown, has to govern the tolerance. Instant-quote portals can override a tighter print tolerance unless the quote option says the shop will read the drawing. A floor shop can confirm the marked features in the quote.",
  },
  {
    question: "Does this list include Xometry, Fictiv, or MacroFab?",
    answer:
      "No. Those three rows are manufacturing networks. This page lists US floor shops that publish CNC machining, sheet metal, 3D printing, or injection molding.",
  },
  {
    question: "What does a missing minimum mean?",
    answer:
      "A missing minimum means the shop did not publish a piece floor. It is not a one-piece minimum. Confirm the floor with the shop. Published minimums on this page are the numbers the shop printed.",
  },
];

export const metadata: Metadata = pageMeta({
  title,
  description,
  path: "/compare/xometry-alternatives",
});

export default function XometryAlternativesPage() {
  const rows = xometryAlternatives();
  const network = shops.find((shop) => shop.id === "xometry");
  return (
    <div className="page compare-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "Xometry alternatives", path: "/compare/xometry-alternatives" },
        ])}
      />
      <JsonLd data={faqJsonLd(faqs)} />
      <header className="titleblock">
        <div className="tb-title">
          <p className="kicker">Compare</p>
          <h1>Xometry alternatives</h1>
          <p className="lede">
            Direct US CNC, sheet metal, 3D printing, and injection molding shops for a drawing-controlled quote and a conversation with the floor.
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
        <Link href="/shop/xometry">Xometry</Link>
        <Link href="/process/cnc-machining">CNC machining</Link>
        <Link href="/process/sheet-metal">Sheet metal</Link>
        <Link href="/process/3d-printing">3D printing</Link>
        <Link href="/process/injection-molding">Injection molding</Link>
        <Link href="/compare/sendcutsend-alternatives">SendCutSend alternatives</Link>
        <Link href="/blog/instant-quote-tolerance-trap">Instant-quote tolerance trap</Link>
      </nav>
      <article className="note-body">
        <section>
          <h2>When a network works</h2>
          <p>
            {network
              ? `${network.name} is a manufacturing network in this index. Headquarters are in ${network.city}, ${network.state}. A quote is routed to a partner shop, and the network is global. Use it when one upload and an instant price matter more than naming the floor, and require the ship-from country before you award the job.`
              : "Use a manufacturing network when one upload and an instant price matter more than naming the floor, and confirm which country makes the part."}
          </p>
        </section>
        <section>
          <h2>When a direct shop wins</h2>
          <p>
            A direct shop wins when the print has a few critical tolerances, when you need to ask the machinist a question, and when you do not want a broker between the drawing and the machine. The list shows US floor shops only. Shortlist a row to build a supplier-neutral RFQ from the directory.
          </p>
        </section>
      </article>
      <CompareShops rows={rows} caption="Direct US shops" />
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
