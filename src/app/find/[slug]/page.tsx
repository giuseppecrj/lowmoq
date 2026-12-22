import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShopCards } from "@/components/ShopCards";
import { JsonLd } from "@/components/JsonLd";
import { processFromSlug, processMeta, type ProcessId } from "@/lib/catalog";
import { findPageBySlug, findShops, publishedFindPages } from "@/lib/find";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { shopsForProcess } from "@/lib/site";

type Params = { slug: string };
type Search = { process?: string; qty?: string; notes?: string; material?: string };

const FIND_PROCESS: Record<string, string> = {
  "prototype-sheet-metal-under-50": "sheet-metal",
  "short-run-us-injection-molding": "injection-molding",
  "small-batch-3d-printing-usa": "3d-printing",
};

export function generateStaticParams() {
  return publishedFindPages().map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const page = findPageBySlug(slug);
  if (page) {
    return pageMeta({
      title: `${page.title} | LOWMOQ`,
      description: page.description,
      path: `/find/${page.slug}`,
    });
  }
  const process = processFromSlug(slug);
  if (!process) return {};
  const rows = shopsForProcess(process);
  if (rows.length === 0) return {};
  const label = processMeta(process).label;
  return pageMeta({
    title: `${label} shops | LOWMOQ`,
    description: `${rows.length} US shops list ${label.toLowerCase()}. Email an RFQ where the catalog has a verified address.`,
    path: `/find/${process}`,
  });
}

export default async function FindPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const page = findPageBySlug(slug);
  const processId: ProcessId | null = page ? ((FIND_PROCESS[page.slug] as ProcessId | undefined) ?? null) : processFromSlug(slug);
  if (!page && !processId) notFound();
  const rows = page ? findShops(page) : shopsForProcess(processId as ProcessId);
  if (rows.length === 0) notFound();
  const processLabel = processId ? processMeta(processId).label : "";
  const title = page ? page.title : `${processLabel} shops`;
  const lede = page
    ? page.lede
    : `${rows.length} US shops list ${processLabel.toLowerCase()}. Confirm price, process, and ship date with the shop.`;
  const rfq = {
    process: query.process || processId || "",
    quantity: query.qty || "",
    material: query.material || "",
    notes: query.notes || "",
  };

  return (
    <div className="page catalog">
      {page ? (
        <>
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "Directory", path: "/" },
              { name: page.title, path: `/find/${page.slug}` },
            ])}
          />
          <JsonLd data={faqJsonLd(page.faqs)} />
        </>
      ) : (
        <>
          <JsonLd data={itemListJsonLd(rows, title, `/find/${slug}`)} />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "Directory", path: "/" },
              { name: title, path: `/find/${slug}` },
            ])}
          />
        </>
      )}
      <header className="titleblock">
        <div className="tb-title">
          <p className="kicker">Find</p>
          <h1>{title}</h1>
          <p className="lede">{lede}</p>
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
        {processId ? <Link href={`/process/${processId}`}>{processMeta(processId).label}</Link> : null}
        {publishedFindPages()
          .filter((item) => item.slug !== slug)
          .map((item) => (
            <Link key={item.slug} href={`/find/${item.slug}`}>
              {item.title}
            </Link>
          ))}
      </nav>
      {page ? (
        <article className="note-body">
          {page.guidance.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </article>
      ) : null}
      <ShopCards rows={rows} rfq={rfq} />
      {page ? (
        <section className="note-body">
          <h2>Questions</h2>
          {page.faqs.map((item) => (
            <div key={item.question}>
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
            </div>
          ))}
        </section>
      ) : null}
      <p className="fine" style={{ marginTop: 16 }}>
        Specs come from each shop’s own site. Confirm price, process, and ship date with the shop. <Link href="/">Back to directory</Link>
      </p>
    </div>
  );
}
