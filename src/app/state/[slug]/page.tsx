import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpecIndex } from "@/components/SpecIndex";
import { MOQ_TIERS, processMeta, stateFromSlug, stateName } from "@/lib/catalog";
import { itemListJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";
import { coveredProcessIds, coveredStateCodes, shopsForState } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams() {
  return coveredStateCodes().map((code) => ({ slug: code.toLowerCase() }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const code = stateFromSlug(slug);
  if (!code) return {};
  const rows = shopsForState(code);
  const name = stateName(code);
  const title = `${name} — small-batch manufacturers | LOWMOQ`;
  const description = `${rows.length} small-batch shops list a ${name} plant or studio. Compare process, published minimum, and lead time.`;
  return pageMeta({ title, description, path: `/state/${code.toLowerCase()}` });
}

export default async function StatePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const code = stateFromSlug(slug);
  if (!code || shopsForState(code).length === 0) notFound();
  const rows = shopsForState(code);
  const name = stateName(code);
  const processes = coveredProcessIds(rows);
  const links = [
    ...coveredStateCodes()
      .filter((item) => item !== code)
      .map((item) => ({ href: `/state/${item.toLowerCase()}`, label: stateName(item) })),
    ...processes.map((id) => ({ href: `/process/${id}`, label: processMeta(id).label })),
    ...MOQ_TIERS.map((tier) => ({ href: `/moq/${tier.id}`, label: `MOQ ${tier.label}` })),
  ];
  return (
    <SpecIndex
      kicker={code}
      title={name}
      lede={`${rows.length} indexed shops list a ${name} plant or studio. NYC boroughs and the rest of New York share this state page.`}
      rows={rows}
      jsonLd={itemListJsonLd(rows, `${name} shops`, `/state/${code.toLowerCase()}`)}
      links={links}
      path={`/state/${code.toLowerCase()}`}
    />
  );
}
