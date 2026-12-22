import type { Metadata } from "next";
import Link from "next/link";
import { DispatchSignup } from "@/components/DispatchSignup";
import { JsonLd } from "@/components/JsonLd";
import { fieldNotes } from "@/data/field-notes";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

const title = "LOWMOQ Blog | LOWMOQ";
const description =
  "Small-batch US manufacturing guides, shop teardowns, and buyer notes on process choice, published minimums, and RFQs.";

export const metadata: Metadata = pageMeta({ title, description, path: "/blog", rss: true });

export default function BlogPage() {
  return (
    <div className="page shop-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />
      <header className="titleblock">
        <div className="tb-title">
          <p className="kicker">Blog</p>
          <h1>LOWMOQ Blog</h1>
          <p className="lede">Small-batch US manufacturing guides, shop teardowns, and buyer notes.</p>
        </div>
      </header>
      <ul className="note-index">
        {fieldNotes.map((note) => (
          <li key={note.slug}>
            <Link href={`/blog/${note.slug}`}>
              <span className="kicker">{note.published}</span>
              <h2>{note.title}</h2>
              <p>{note.dek}</p>
            </Link>
          </li>
        ))}
      </ul>
      <div style={{ marginTop: 28 }}>
        <DispatchSignup sourcePath="/blog" />
      </div>
    </div>
  );
}
