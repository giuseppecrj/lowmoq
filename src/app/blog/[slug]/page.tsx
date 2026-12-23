import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { CopyChecklist } from "@/components/CopyChecklist";
import { DispatchSignup } from "@/components/DispatchSignup";
import { JsonLd } from "@/components/JsonLd";
import { fieldNoteBySlug, fieldNotes, noteSources, type FieldNote } from "@/data/field-notes";
import { shops } from "@/data/shops";
import { processFromSlug } from "@/lib/catalog";
import { articleJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { canonicalMalformedPath } from "@/lib/malformed-path";
import { pageMeta } from "@/lib/meta";

type Params = { slug: string };

const RFQ_CHECKLIST = `RFQ
Part / project:
Process: CNC machining
Material:
Quantity:
Follow-on quantity:
Target ship date:
Tolerances / finish:

Please quote this quantity and say whether a follow-on quantity changes the price or the lead time.
I will provide a STEP file and an engineering drawing with the critical tolerances.`;

export function generateStaticParams() {
  return fieldNotes.map((note) => ({ slug: note.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const note = fieldNoteBySlug(slug);
  if (!note) return {};
  const description = note.dek.length <= 155 ? note.dek : `${note.dek.slice(0, 154).replace(/\s+\S*$/, "").trimEnd()}…`;
  return pageMeta({
    title: note.title.length <= 60 ? `${note.title} | LOWMOQ` : note.title,
    description,
    path: `/blog/${note.slug}`,
    type: "article",
  });
}

function relatedShop(note: FieldNote) {
  for (const link of note.links) {
    const process = link.href.startsWith("/process/") ? processFromSlug(link.href.slice("/process/".length)) : null;
    if (!process) continue;
    const shop = shops.find((item) => item.processes.includes(process) && item.kind === "floor");
    if (shop) return shop;
  }
  return shops.find((item) => item.kind === "floor") ?? shops[0];
}

export default async function BlogPostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const malformed = canonicalMalformedPath(`/blog/${slug}`);
  if (malformed) permanentRedirect(malformed);
  const note = fieldNoteBySlug(slug);
  if (!note) notFound();
  const shop = relatedShop(note);
  return (
    <div className="page shop-page">
      <JsonLd data={articleJsonLd(note)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: note.title, path: `/blog/${note.slug}` },
        ])}
      />
      <header className="titleblock">
        <div className="tb-title">
          <p className="kicker">{note.published}</p>
          <h1>{note.title}</h1>
          <p className="lede">{note.dek}</p>
        </div>
      </header>
      <nav className="landings" aria-label="This post in the blog">
        <Link href="/">Back to directory</Link>
        <Link href="/blog">Back to Blog</Link>
        <Link href="/partner">Partner</Link>
        {note.links.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
      <article className="note-body">
        {note.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 48)}>{paragraph}</p>
            ))}
          </section>
        ))}
        {note.slug === "forty-eight-hour-rfq" ? (
          <section>
            <h2>Copyable RFQ</h2>
            <p>Paste this into the shop form, then fill the blanks. The directory builder keeps the same fields and stays supplier-neutral when more than one shop is shortlisted.</p>
            <pre className="checklist">{RFQ_CHECKLIST}</pre>
            <CopyChecklist text={RFQ_CHECKLIST} />
            <p>
              <Link href="/">Open the directory and build an RFQ</Link>
            </p>
          </section>
        ) : null}
        {noteSources(note).length ? (
          <div className="note-sources">
            <p className="kicker">Sources</p>
            <ul>
              {noteSources(note).map((source) => (
                <li key={source.href}>
                  <a href={source.href} rel="noreferrer">
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </article>
      <div className="shop-actions">
        <Link className="btn" href="/blog">
          Back to Blog
        </Link>
        {shop ? (
          <Link className="btn btn-signal" href={`/shop/${shop.id}`}>
            See {shop.name}
          </Link>
        ) : null}
      </div>
      <div style={{ marginTop: 28 }}>
        <DispatchSignup sourcePath={`/blog/${note.slug}`} kicker="Monday Dispatch" />
      </div>
    </div>
  );
}
