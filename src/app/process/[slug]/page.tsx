import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpecIndex } from "@/components/SpecIndex";
import { MOQ_TIERS, processFromSlug, processMeta, stateName } from "@/lib/catalog";
import { itemListJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { compareLinksForProcess } from "@/lib/compare";
import { coveredProcessIds, shopsForProcess } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams() {
  return coveredProcessIds().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const id = processFromSlug(slug);
  if (!id) return {};
  const rows = shopsForProcess(id);
  const label = processMeta(id).label;
  const title = `${label} — US small-batch shops | LOWMOQ`;
  const description = `${rows.length} US shops list ${label.toLowerCase()}. Compare published minimums, lead times, and what still needs a quote.`;
  return pageMeta({ title, description, path: `/process/${id}` });
}

export default async function ProcessPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const id = processFromSlug(slug);
  if (!id || shopsForProcess(id).length === 0) notFound();
  const rows = shopsForProcess(id);
  const label = processMeta(id).label;
  const states = [...new Set(rows.map((shop) => shop.state).filter(Boolean))].sort();
  const links = [
    ...coveredProcessIds()
      .filter((item) => item !== id)
      .map((item) => ({ href: `/process/${item}`, label: processMeta(item).short })),
    ...states.map((code) => ({ href: `/state/${code.toLowerCase()}`, label: stateName(code) })),
    ...MOQ_TIERS.map((tier) => ({ href: `/moq/${tier.id}`, label: `MOQ ${tier.label}` })),
    ...compareLinksForProcess(id),
  ];
  return (
    <SpecIndex
      kicker="Process"
      title={label}
      lede={`${rows.length} shops list ${label.toLowerCase()}. Compare the published minimum, the lead time, and what still needs a quote.`}
      rows={rows}
      jsonLd={itemListJsonLd(rows, `${label} shops`, `/process/${id}`)}
      links={links}
      path={`/process/${id}`}
      batchSelect
    />
  );
}
