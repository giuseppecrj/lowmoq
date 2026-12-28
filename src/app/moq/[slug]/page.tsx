import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpecIndex } from "@/components/SpecIndex";
import { MOQ_TIERS, moqFromSlug, processMeta, stateName } from "@/lib/catalog";
import { itemListJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { coveredProcessIds, shopsForMoq } from "@/lib/site";

type Params = { slug: string };

const COPY: Record<string, { title: string; lede: string }> = {
  "1-10": {
    title: "US manufacturers with minimum orders of 1 to 10 parts",
    lede: "Shops that publish a minimum order of 10 parts or fewer. Shops that have not published a minimum are listed in the directory, not in this band.",
  },
  "11-50": {
    title: "US manufacturers with minimum orders of 11 to 50 parts",
    lede: "Shops that publish a minimum order of 11 through 50 parts. A published minimum of exactly 50 stays in this band.",
  },
  "50-plus": {
    title: "US manufacturers with minimum orders of 51 or more parts",
    lede: "Shops that publish a minimum order of 51 parts or higher.",
  },
};

export function generateStaticParams() {
  return MOQ_TIERS.map((tier) => ({ slug: tier.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const id = moqFromSlug(slug);
  if (!id) return {};
  const rows = shopsForMoq(id);
  const description = `${rows.length} shops publish a minimum order in this band. ${COPY[id].lede}`;
  return pageMeta({ title: `${COPY[id].title} | LOWMOQ`, description, path: `/moq/${id}` });
}

export default async function MoqPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const id = moqFromSlug(slug);
  if (!id) notFound();
  const rows = shopsForMoq(id);
  const states = [...new Set(rows.map((shop) => shop.state).filter(Boolean))].sort();
  const links = [
    ...MOQ_TIERS.filter((tier) => tier.id !== id).map((tier) => ({ href: `/moq/${tier.id}`, label: `MOQ ${tier.label}` })),
    ...coveredProcessIds(rows).map((processId) => ({ href: `/process/${processId}`, label: processMeta(processId).label })),
    ...states.map((code) => ({ href: `/state/${code.toLowerCase()}`, label: stateName(code) })),
  ];
  return (
    <SpecIndex
      kicker="MOQ"
      title={COPY[id].title}
      lede={COPY[id].lede}
      rows={rows}
      jsonLd={itemListJsonLd(rows, COPY[id].title, `/moq/${id}`)}
      links={links}
      path={`/moq/${id}`}
    />
  );
}
