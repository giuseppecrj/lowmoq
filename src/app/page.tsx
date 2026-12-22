import type { Metadata } from "next";
import { Directory } from "@/components/Directory";
import { JsonLd } from "@/components/JsonLd";
import { shops } from "@/data/shops";
import { SITE_NAME, processMeta, stateName, moqTierMeta } from "@/lib/catalog";
import { approvedClaimShopIds } from "@/lib/claims";
import { bareLanding, filterShops, parseState, stateToQuery, type FilterState } from "@/lib/filter";
import { homeJsonLd, itemListJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/meta";

export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;

function titleFor(state: FilterState): string {
  const bits: string[] = [];
  if (state.processes.length) bits.push(state.processes.map((id) => processMeta(id).label).join(", "));
  if (state.qty) bits.push(`${state.qty} parts`);
  if (state.moq) bits.push(`published minimum ${moqTierMeta(state.moq).label}`);
  if (state.states.length) bits.push(state.states.map((code) => stateName(code)).join(", "));
  if (state.materials.length) bits.push(state.materials.join(", "));
  if (state.lead) bits.push(state.lead);
  if (state.prototypeOnly) bits.push("prototype-friendly");
  if (state.dfmOnly) bits.push("DFM help");
  if (!bits.length) return `${SITE_NAME} — US small-batch hardware manufacturers`;
  return `${SITE_NAME} — ${bits.join(" · ")}`;
}

function canonicalPath(state: FilterState): string {
  if (bareLanding(state) && state.processes.length === 1 && state.states.length === 0 && !state.moq) {
    return `/process/${state.processes[0]}`;
  }
  if (bareLanding(state) && state.states.length === 1 && state.processes.length === 0 && !state.moq) {
    return `/state/${state.states[0].toLowerCase()}`;
  }
  if (bareLanding(state) && state.moq && !state.qty && state.processes.length === 0 && state.states.length === 0) {
    return `/moq/${state.moq}`;
  }
  const query = stateToQuery(state);
  return query ? `/${query}` : "/";
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const state = parseState(await searchParams);
  const title = titleFor(state);
  const description =
    "Compare US shops and manufacturing networks by process, published minimum order, and lead time. Confirm unpublished minimums with the shop.";
  const rows = filterShops(shops, state);
  const filtered = Boolean(stateToQuery(state));
  return pageMeta({
    title,
    description,
    path: "/",
    noindex: filtered && rows.length === 0,
    rss: true,
  });
}

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const state = parseState(await searchParams);
  const claimedIds = await approvedClaimShopIds();
  const rows = filterShops(shops, state);
  const bare = !stateToQuery(state);
  return (
    <>
      <JsonLd data={bare ? homeJsonLd(shops) : itemListJsonLd(rows, titleFor(state), canonicalPath(state))} />
      <Directory initialState={state} claimedIds={claimedIds} />
    </>
  );
}
