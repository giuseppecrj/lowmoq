import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShopCards } from "@/components/ShopCards";
import { JsonLd } from "@/components/JsonLd";
import { findPageBySlug, findShops, publishedFindPages } from "@/lib/find";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

type Params = { slug: string };

export function generateStaticParams() {
  return publishedFindPages().map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const page = findPageBySlug(slug);
  if (!page) return {};
  return pageMeta({
    title: `${page.title} | LOWMOQ`,
    description: page.description,
    path: `/find/${page.slug}`,
  });
}

export default async function FindPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const page = findPageBySlug(slug);
  if (!page) notFound();
  const rows = findShops(page);
  return (
    <div className="page catalog">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Directory", path: "/" },
          { name: page.title, path: `/find/${page.slug}` },
        ])}
      />
      <JsonLd data={faqJsonLd(page.faqs)} />
      <header className="titleblock">
        <div className="tb-title">
          <p className="kicker">Find</p>
          <h1>{page.title}</h1>
          <p className="lede">{page.lede}</p>
        </div>
        <div className="tb-meta">
          <div>
            <span className="tb-k">Shops</span>
            <span className="tb-v">{String(rows.length).padStart(2, "0")}</span>
          </div>
        </div>
      </header>
      <nav className="landings" aria-label="Related pages">
        <Link href="/">Directory</Link>
        <Link href="/agents">For agents</Link>
        {publishedFindPages()
          .filter((item) => item.slug !== page.slug)
          .map((item) => (
            <Link key={item.slug} href={`/find/${item.slug}`}>
              {item.title}
            </Link>
          ))}
      </nav>
      <article className="note-body">
        {page.guidance.map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>{paragraph}</p>
        ))}
      </article>
      <ShopCards rows={rows} />
      <section className="note-body">
        <h2>Questions</h2>
        {page.faqs.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>
      <p className="fine" style={{ marginTop: 16 }}>
        Specs come from each shop’s own site. Confirm price, process, and ship date with the shop. <Link href="/">Back to directory</Link>
      </p>
    </div>
  );
}
