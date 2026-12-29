"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { shops } from "@/data/shops";
import {
  LEAD_BANDS,
  MATERIAL_FAMILIES,
  DFM_CHECKS,
  MOQ_TIERS,
  PROCESS_GROUPS,
  PROCESSES,
  leadBand,
  materialFamilies,
  moqTier,
  moqTierMeta,
  orderedProcesses,
  placeLine,
  processMeta,
  stateName,
  type DfmCheck,
  type LeadBandId,
  type MaterialFamilyId,
  type ProcessId,
  type Shop,
  type SortId,
  type ViewId,
} from "@/lib/catalog";
import { activeFilterCount, DEFAULT_STATE, filterShops, parseState, stateToQuery, type FilterState } from "@/lib/filter";
import { FINDER_PILLS, QTY_PRESETS, sameProcesses, writeRfqContext } from "@/lib/buyer";
import { publishedFindPages } from "@/lib/find";
import { BatchSelectToggle } from "./BatchSelectToggle";
import { DispatchSignup } from "./DispatchSignup";
import { Modal } from "./Modal";
import { ProcessIcon } from "./ProcessIcon";
import { ShopCards } from "./ShopCards";
import { ShopSheet } from "./ShopSheet";
import { ShortlistButton } from "./ShortlistButton";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function describe(state: FilterState, shown: number, total: number): string {
  const bits = [`Showing ${shown} / ${total}`];
  if (state.processes.length) {
    const joiner = state.processMode === "all" ? " + " : " / ";
    bits.push(state.processes.map((id) => processMeta(id).label).join(joiner));
  }
  if (state.qty) bits.push(`${state.qty} parts`);
  if (state.includeUnpublished) bits.push("Includes unpublished minimums");
  if (state.moq) bits.push(`Published minimum ${moqTierMeta(state.moq).label}`);
  if (state.states.length) bits.push(state.states.join(" / "));
  if (state.materials.length) bits.push(state.materials.join(" / "));
  if (state.lead) bits.push(state.lead);
  if (state.prototypeOnly) bits.push("Prototype-friendly");
  if (state.dfmOnly) bits.push("DFM help");
  if (state.floorOnly) bits.push("Floor shops");
  if (state.hasMcp) bits.push("Has MCP");
  if (state.dfmCheck) bits.push(DFM_CHECKS.find((item) => item.id === state.dfmCheck)?.label ?? state.dfmCheck);
  if (state.q.trim()) bits.push(`"${state.q.trim()}"`);
  return bits.join("  ·  ");
}

const STATE_CODES = [...new Set(shops.map((shop) => shop.state).filter(Boolean))].sort((a, b) =>
  stateName(a).localeCompare(stateName(b)),
);

function emptyReason(state: FilterState): string {
  if (state.qty && !state.includeUnpublished) {
    return `No shop publishes a minimum at or below ${state.qty}. Include shops with unpublished minimums, or raise the quantity.`;
  }
  if (state.processes.length) return "No shop matches this process with the other filters still on.";
  if (state.moq) return "No shop has a published minimum in that band.";
  return "Nothing in the index matches these filters.";
}

function relaxFilter(state: FilterState): Partial<FilterState> {
  if (state.qty && !state.includeUnpublished) return { includeUnpublished: true };
  if (state.lead) return { lead: null };
  if (state.moq) return { moq: null };
  if (state.states.length) return { states: [] };
  if (state.materials.length) return { materials: [] };
  if (state.processes.length) return { processes: [], processMode: "any" };
  if (state.qty) return { qty: null };
  return { q: "" };
}

function relaxLabel(state: FilterState): string {
  if (state.qty && !state.includeUnpublished) return "Include unpublished minimums";
  if (state.lead) return "Clear lead time";
  if (state.moq) return "Clear minimum band";
  if (state.states.length) return "Clear states";
  if (state.materials.length) return "Clear materials";
  if (state.processes.length) return "Clear process";
  if (state.qty) return "Clear quantity";
  return "Clear search";
}

export function Directory({ initialState, claimedIds = [] }: { initialState: FilterState; claimedIds?: string[] }) {
  const [state, setState] = useState(initialState);
  const [openId, setOpenId] = useState<string | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);
  const [draft, setDraft] = useState<FilterState | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const skipUrl = useRef(true);
  const [finderOpen, setFinderOpen] = useState(true);
  const router = useRouter();

  const rows = useMemo(() => filterShops(shops, state), [state]);
  const openShop = shops.find((shop) => shop.id === openId) ?? null;
  const locked = Boolean(openShop || indexOpen);
  useEffect(() => {
    if (skipUrl.current) {
      skipUrl.current = false;
      return;
    }
    const next = stateToQuery(state);
    const current = window.location.pathname + window.location.search;
    const target = next ? `/${next}` : "/";
    if (current !== target) router.replace(target, { scroll: false });
  }, [state, router]);

  useEffect(() => {
    function saveScroll() {
      window.sessionStorage.setItem("lowmoq-directory-scroll", String(window.scrollY));
    }
    function syncFromUrl() {
      if (window.location.pathname !== "/") return;
      const params = Object.fromEntries(new URLSearchParams(window.location.search));
      const next = parseState(params);
      setState(next);
      if (window.matchMedia("(max-width: 767px)").matches) setFinderOpen(false);
      const saved = window.sessionStorage.getItem("lowmoq-directory-scroll");
      if (saved) window.requestAnimationFrame(() => window.scrollTo(0, Number(saved)));
    }
    function onShopClick(event: MouseEvent) {
      const link = (event.target as HTMLElement | null)?.closest("a");
      if (link?.getAttribute("href")?.startsWith("/shop/")) saveScroll();
    }
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener("pageshow", syncFromUrl);
    window.addEventListener("pagehide", saveScroll);
    document.addEventListener("click", onShopClick, true);
    return () => {
      saveScroll();
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener("pageshow", syncFromUrl);
      window.removeEventListener("pagehide", saveScroll);
      document.removeEventListener("click", onShopClick, true);
    };
  }, []);

  useEffect(() => {
    const process = state.processes.map((id) => processMeta(id).label).join(", ");
    writeRfqContext({ process, quantity: state.qty ? String(state.qty) : "" });
  }, [state.processes, state.qty]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!indexOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeFilters();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [indexOpen]);

  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);

  function patch(partial: Partial<FilterState>) {
    setState((current) => ({ ...current, ...partial }));
  }

  function toggleProcess(id: ProcessId) {
    setState((current) => ({
      ...current,
      processes: current.processes.includes(id)
        ? current.processes.filter((item) => item !== id)
        : [...current.processes, id],
    }));
  }

  function resetFilters() {
    setState((current) => ({ ...DEFAULT_STATE, sort: current.sort, view: current.view }));
  }

  function openFilters() {
    setDraft(state);
    setIndexOpen(true);
  }

  function closeFilters() {
    setDraft(null);
    setIndexOpen(false);
  }

  function patchDraft(partial: Partial<FilterState>) {
    setDraft((current) => (current ? { ...current, ...partial } : current));
  }

  function toggleDraftProcess(id: ProcessId) {
    setDraft((current) =>
      current
        ? {
            ...current,
            processes: current.processes.includes(id)
              ? current.processes.filter((item) => item !== id)
              : [...current.processes, id],
          }
        : current,
    );
  }

  function applyFilters() {
    if (!draft) return;
    setState((current) => ({ ...draft, q: current.q, view: current.view }));
    closeFilters();
  }

  function clearDraft() {
    setDraft((current) =>
      current
        ? {
            ...current,
            processes: [],
            processMode: "any",
            moq: null,
            qty: null,
            includeUnpublished: false,
            states: [],
            materials: [],
            lead: null,
            prototypeOnly: false,
            dfmOnly: false,
            floorOnly: false,
            hasMcp: false,
            dfmCheck: null,
          }
        : current,
    );
  }

  const counts = useMemo(() => {
    const map = new Map<ProcessId, number>();
    for (const process of PROCESSES) {
      map.set(
        process.id,
        shops.filter((shop) => shop.processes.includes(process.id)).length,
      );
    }
    return map;
  }, []);

  return (
    <div className={state.view === "table" ? "page directory view-ledger" : "page directory view-cards"}>
      <a className="skip" href="#rows">
        Skip to shops
      </a>
      <div {...(locked ? { inert: true } : {})}>
        <header className="buyer-hero">
          <h1>Find a US shop for your first 50 parts.</h1>
          <p className="lede">
            Compare {shops.length} shops by process, published minimum, and lead time.
          </p>
          <p className="fine sourcing-line">
            <Link href="/sourcing">$149 sourcing shortlist</Link>
            {" "}for one part.
          </p>
          <div className="finder-bar">
            <label className="search">
              <span className="sr-only">Search shops</span>
              <input
                ref={searchRef}
                value={state.q}
                placeholder="Search name, city, material"
                onChange={(event) => patch({ q: event.target.value })}
              />
              <kbd>/</kbd>
            </label>
            <p className="count" aria-live="polite">
              {rows.length} / {shops.length}
            </p>
          </div>
          <div className="finder-tools">
            <button type="button" className="text-link finder-edit" onClick={() => setFinderOpen((open) => !open)}>
              {finderOpen ? "Hide process and quantity" : state.processes.length || state.qty ? "Change process or quantity" : "Choose process or quantity"}
            </button>
          </div>
          {finderOpen ? (
          <div className="finder">
            <div className="finder-row">
              <p className="kicker">Process</p>
              <div className="finder-pills" role="group" aria-label="What process do you need?">
                <button
                  type="button"
                  className="finder-pill"
                  aria-pressed={state.processes.length === 0}
                  onClick={() => patch({ processes: [], processMode: "any" })}
                >
                  All
                </button>
                {FINDER_PILLS.map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    className="finder-pill"
                    aria-pressed={sameProcesses(state.processes, pill.processes)}
                    onClick={() => {
                      patch({ processes: pill.processes, processMode: "any" });
                      if (window.matchMedia("(max-width: 767px)").matches) setFinderOpen(false);
                    }}
                  >
                    <ProcessIcon id={pill.processes[0]} />
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="finder-row">
              <p className="kicker">Quantity</p>
              <div className="qty-row">
                <label>
                  <span className="sr-only">Order quantity</span>
                  <input
                    inputMode="numeric"
                    min={1}
                    type="number"
                    value={state.qty ?? ""}
                    placeholder="25"
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      patch({ qty: Number.isInteger(next) && next >= 1 ? next : null });
                    }}
                  />
                </label>
                <div className="finder-pills" role="group" aria-label="Quantity presets">
                  {QTY_PRESETS.map((qty) => (
                    <button key={qty} type="button" className="finder-pill qty-pill" aria-pressed={state.qty === qty} onClick={() => { patch({ qty }); if (window.matchMedia("(max-width: 767px)").matches) setFinderOpen(false); }}>
                      {qty}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="finder-secondary">
              <label className="check direct-toggle">
                <input type="checkbox" checked={state.floorOnly} onChange={() => patch({ floorOnly: !state.floorOnly })} />
                <span>Direct shops only</span>
              </label>
              <label className="check unpublished-toggle">
                <input
                  type="checkbox"
                  checked={state.includeUnpublished}
                  onChange={() => patch({ includeUnpublished: !state.includeUnpublished })}
                />
                <span>Include unpublished minimums</span>
              </label>
              <label className="check mcp-toggle">
                <input type="checkbox" checked={state.hasMcp} onChange={() => patch({ hasMcp: !state.hasMcp })} />
                <span>Has MCP</span>
              </label>
            </div>
          </div>
          ) : state.processes.length || state.qty ? (
            <p className="finder-summary">
              {state.processes.length ? state.processes.map((id) => processMeta(id).label).join(", ") : "Any process"}
              {state.qty ? ` · ${state.qty} parts` : ""}
            </p>
          ) : null}
        </header>

        <div className="frame">
        <div className="workspace">
          <aside className="index index-desktop">
            <IndexPanel
              scope="side"
              state={state}
              counts={counts}
              onProcess={toggleProcess}
              onPatch={patch}
              onReset={resetFilters}
            />
          </aside>
          <section className="main">
            <div className="toolbar">
              <div className="phone-tools results-bar">
                <p className="results-count">{rows.length} shops</p>
                <button type="button" className="text-link filters-btn" aria-expanded={indexOpen} onClick={openFilters}>
                  Filters{activeFilterCount(state) ? ` (${activeFilterCount(state)})` : ""}
                </button>
              </div>
              <div className="sorts desk-only" role="group" aria-label="Sort">
                <SortButton current={state.sort} id="moq" onPatch={patch}>
                  Lowest MOQ
                </SortButton>
                <SortButton current={state.sort} id="lead" onPatch={patch}>
                  Fastest lead
                </SortButton>
                <SortButton current={state.sort} id="az" onPatch={patch}>
                  A–Z
                </SortButton>
              </div>
              <div className="views desk-only" role="group" aria-label="View">
                <ViewButton current={state.view} id="plate" onPatch={patch}>
                  Index
                </ViewButton>
                <ViewButton current={state.view} id="table" onPatch={patch}>
                  Ledger
                </ViewButton>
              </div>
            </div>
            <FilterChips state={state} onPatch={patch} />
            {stateToQuery(state) ? (
            <p className="spec-line">
              {describe(state, rows.length, shops.length)}
            </p>
            ) : null}
            <div id="rows">
              {rows.length === 0 ? (
                <div className="empty">
                  <p className="kicker">No match</p>
                  <p>{emptyReason(state)}</p>
                  <button type="button" className="btn" onClick={() => patch(relaxFilter(state))}>
                    {relaxLabel(state)}
                  </button>
                  <button type="button" className="btn" onClick={resetFilters}>
                    Clear filters
                  </button>
                  <p className="fine">
                    <Link href="/sourcing">$149 sourcing shortlist</Link>
                    {" "}for one part.
                  </p>
                </div>
              ) : (
                <>
                  <ShopCards
                    rows={rows}
                    claimedIds={claimedIds}
                    batchSelect
                    rfq={{
                      process: state.processes.map((id) => processMeta(id).label).join(", "),
                      quantity: state.qty ? String(state.qty) : "",
                    }}
                  />
                  {state.view === "table" ? <SpecTable rows={rows} claimedIds={claimedIds} onOpen={setOpenId} /> : null}
                </>
              )}
            </div>
          </section>
        </div>
          <footer className="colophon">
            <div className="colophon-copy">
              <p className="kicker">About</p>
              <p className="fine">
                <Link href="/partner#verify">How we verify shops</Link>
                {" · "}
                Published minimums are listed separately from shops that have not printed one.
              </p>
              <nav className="landings" aria-label="MOQ bands">
                <Link href="/moq/1-10">MOQ 1–10</Link>
                <Link href="/moq/11-50">MOQ 11–50</Link>
                <Link href="/moq/50-plus">MOQ 51+</Link>
                <Link href="/blog">Blog</Link>
                <Link href="/compare/sendcutsend-alternatives">SendCutSend alternatives</Link>
                <Link href="/compare/xometry-alternatives">Xometry alternatives</Link>
                <Link href="/partner">Partner</Link>
                <Link href="/submit">Submit a shop</Link>
                <Link href="/agents">For Agents / API</Link>
                {publishedFindPages().map((page) => (
                  <Link key={page.slug} href={`/find/${page.slug}`}>
                    {page.title}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="colophon-side">
              <DispatchSignup sourcePath="/" />
                <Link className="text-link" href="/submit">
                  Submit a shop
                </Link>
                <Link className="text-link" href="/?view=ledger">
                  Spec ledger
                </Link>
            </div>
          </footer>
        </div>
      </div>

      <Modal open={Boolean(indexOpen && draft)} title="Filters" onClose={closeFilters}>
        {draft ? (
          <>
            <div className="filter-sheet-body">
              <div className="sorts" role="group" aria-label="Sort">
                <SortButton current={draft.sort} id="moq" onPatch={patchDraft}>
                  Lowest MOQ
                </SortButton>
                <SortButton current={draft.sort} id="lead" onPatch={patchDraft}>
                  Fastest Lead Time
                </SortButton>
                <SortButton current={draft.sort} id="az" onPatch={patchDraft}>
                  A–Z
                </SortButton>
              </div>
              <IndexPanel
                scope="sheet"
                variant="sheet"
                state={draft}
                counts={counts}
                onProcess={toggleDraftProcess}
                onPatch={patchDraft}
                onReset={clearDraft}
              />
            </div>
            <div className="filter-sheet-foot">
              <button type="button" className="btn" onClick={clearDraft}>
                Clear all
              </button>
              <button type="button" className="btn btn-signal" onClick={applyFilters}>
                Apply ({filterShops(shops, { ...draft, q: state.q, view: state.view }).length})
              </button>
            </div>
          </>
        ) : null}
      </Modal>
      {openShop ? (
        <ShopSheet shop={openShop} claimed={claimedIds.includes(openShop.id)} onClose={() => setOpenId(null)} />
      ) : null}
    </div>
  );
}

function SortButton({
  current,
  id,
  onPatch,
  children,
}: {
  current: SortId;
  id: SortId;
  onPatch: (partial: Partial<FilterState>) => void;
  children: string;
}) {
  return (
    <button type="button" className="seg" aria-pressed={current === id} onClick={() => onPatch({ sort: id })}>
      {children}
    </button>
  );
}

function ViewButton({
  current,
  id,
  onPatch,
  children,
}: {
  current: ViewId;
  id: ViewId;
  onPatch: (partial: Partial<FilterState>) => void;
  children: string;
}) {
  return (
    <button type="button" className="seg" aria-pressed={current === id} onClick={() => onPatch({ view: id })}>
      {children}
    </button>
  );
}

function toggleValue<T extends string>(list: T[], id: T): T[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function FilterChips({ state, onPatch }: { state: FilterState; onPatch: (partial: Partial<FilterState>) => void }) {
  const chips: { key: string; label: string; onRemove: () => void }[] = [];
  if (state.processMode === "all" && state.processes.length) {
    chips.push({ key: "mode", label: "Match all", onRemove: () => onPatch({ processMode: "any" }) });
  }
  for (const id of state.processes) {
    chips.push({
      key: `process-${id}`,
      label: processMeta(id).label,
      onRemove: () => onPatch({ processes: state.processes.filter((item) => item !== id) }),
    });
  }
  for (const code of state.states) {
    chips.push({
      key: `state-${code}`,
      label: stateName(code),
      onRemove: () => onPatch({ states: state.states.filter((item) => item !== code) }),
    });
  }
  for (const id of state.materials) {
    const family = MATERIAL_FAMILIES.find((item) => item.id === id);
    chips.push({
      key: `material-${id}`,
      label: family?.label ?? id,
      onRemove: () => onPatch({ materials: state.materials.filter((item) => item !== id) }),
    });
  }
  if (state.lead) {
    const band = LEAD_BANDS.find((item) => item.id === state.lead);
    chips.push({ key: "lead", label: band?.label ?? state.lead, onRemove: () => onPatch({ lead: null }) });
  }
  if (state.prototypeOnly) chips.push({ key: "proto", label: "Prototype", onRemove: () => onPatch({ prototypeOnly: false }) });
  if (state.dfmOnly) chips.push({ key: "dfm", label: "DFM", onRemove: () => onPatch({ dfmOnly: false }) });
  if (state.moq) chips.push({ key: "moq", label: `Published minimum ${moqTierMeta(state.moq).label}`, onRemove: () => onPatch({ moq: null }) });
  if (state.qty) chips.push({ key: "qty", label: `${state.qty} parts`, onRemove: () => onPatch({ qty: null }) });
  if (state.includeUnpublished) chips.push({ key: "unpublished", label: "Unpublished minimums", onRemove: () => onPatch({ includeUnpublished: false }) });
  if (state.floorOnly) chips.push({ key: "floor", label: "Direct shops only", onRemove: () => onPatch({ floorOnly: false }) });
  if (state.hasMcp) chips.push({ key: "hasMcp", label: "Has MCP", onRemove: () => onPatch({ hasMcp: false }) });
  if (state.dfmCheck) {
    const check = DFM_CHECKS.find((item) => item.id === state.dfmCheck);
    chips.push({ key: "dfmCheck", label: check?.label ?? state.dfmCheck, onRemove: () => onPatch({ dfmCheck: null }) });
  }
  if (chips.length === 0) return null;
  return (
    <div className="phone-chips">
      {chips.map((chip) => (
        <button key={chip.key} type="button" className="chip" onClick={chip.onRemove}>
          <span>{chip.label}</span>
          <span aria-hidden="true">×</span>
          <span className="sr-only">Remove {chip.label}</span>
        </button>
      ))}
    </div>
  );
}

function IndexPanel({
  scope,
  state,
  counts,
  onProcess,
  onPatch,
  onReset,
  variant = "side",
}: {
  scope: string;
  state: FilterState;
  counts: Map<ProcessId, number>;
  onProcess: (id: ProcessId) => void;
  onPatch: (partial: Partial<FilterState>) => void;
  onReset: () => void;
  variant?: "side" | "sheet";
}) {
  return (
    <div>
      {variant === "side" ? (
        <div className="section-head refine-head">
          <h2>Refine</h2>
        </div>
      ) : null}
      <div className="section-head">
        <h2>{variant === "side" ? "Capability" : "Process"}</h2>
        <div className="mode" role="group" aria-label="Process match">
          <button type="button" aria-pressed={state.processMode === "any"} onClick={() => onPatch({ processMode: "any" })}>
            Any
          </button>
          <button type="button" aria-pressed={state.processMode === "all"} onClick={() => onPatch({ processMode: "all" })}>
            All
          </button>
        </div>
      </div>
      {PROCESS_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="group-label">{group.label}</p>
          {group.ids.map((id) => {
            const meta = processMeta(id);
            return (
              <label key={id} className="check">
                <input
                  type="checkbox"
                  checked={state.processes.includes(id)}
                  onChange={() => onProcess(id)}
                />
                <span>{meta.label}</span>
                <span className="check-n">{pad(counts.get(id) ?? 0)}</span>
              </label>
            );
          })}
        </div>
      ))}

      <>
          <div className="section-head">
            <h2>Published minimum</h2>
          </div>
          <label className="check">
            <input type="radio" name={`moq-${scope}`} checked={state.moq === null} onChange={() => onPatch({ moq: null })} />
            <span>Any</span>
            <span className="check-n" />
          </label>
          {MOQ_TIERS.map((tier) => (
            <label key={tier.id} className="check">
              <input
                type="radio"
                name={`moq-${scope}`}
                checked={state.moq === tier.id}
                onChange={() => onPatch({ moq: tier.id })}
              />
              <span>{tier.label}</span>
              <span className="check-n">{pad(shops.filter((shop) => shop.moqBasis === "published" && moqTier(shop.minMoq) === tier.id).length)}</span>
            </label>
          ))}
      </>

      <div className="section-head">
        <h2>State</h2>
      </div>
      {STATE_CODES.map((code) => (
        <label key={code} className="check">
          <input
            type="checkbox"
            checked={state.states.includes(code)}
            onChange={() => onPatch({ states: toggleValue(state.states, code) })}
          />
          <span>{stateName(code)}</span>
          <span className="check-n">{pad(shops.filter((shop) => shop.state === code).length)}</span>
        </label>
      ))}

      <div className="section-head">
        <h2>Material</h2>
      </div>
      {MATERIAL_FAMILIES.map((family) => (
        <label key={family.id} className="check">
          <input
            type="checkbox"
            checked={state.materials.includes(family.id)}
            onChange={() => onPatch({ materials: toggleValue(state.materials, family.id as MaterialFamilyId) })}
          />
          <span>{family.label}</span>
          <span className="check-n">{pad(shops.filter((shop) => materialFamilies(shop).includes(family.id)).length)}</span>
        </label>
      ))}

      <div className="section-head">
        <h2>Lead time</h2>
      </div>
      <label className="check">
        <input type="radio" name={`lead-${scope}`} checked={state.lead === null} onChange={() => onPatch({ lead: null })} />
        <span>Any</span>
        <span className="check-n" />
      </label>
      {LEAD_BANDS.map((band) => (
        <label key={band.id} className="check">
          <input
            type="radio"
            name={`lead-${scope}`}
            checked={state.lead === band.id}
            onChange={() => onPatch({ lead: band.id as LeadBandId })}
          />
          <span>{band.label}</span>
          <span className="check-n">{pad(shops.filter((shop) => leadBand(shop.typicalLeadTime) === band.id).length)}</span>
        </label>
      ))}

      <div className="section-head">
        <h2>Shop capabilities</h2>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={state.prototypeOnly}
          onChange={() => onPatch({ prototypeOnly: !state.prototypeOnly })}
        />
        <span>Prototype-friendly</span>
        <span className="check-n" />
      </label>
      <label className="check">
        <input type="checkbox" checked={state.dfmOnly} onChange={() => onPatch({ dfmOnly: !state.dfmOnly })} />
        <span>DFM help</span>
        <span className="check-n" />
      </label>
      <label className="check">
        <input type="checkbox" checked={state.floorOnly} onChange={() => onPatch({ floorOnly: !state.floorOnly })} />
        <span>Direct shops only</span>
        <span className="check-n" />
      </label>
      <label className="check">
        <input type="checkbox" checked={state.hasMcp} onChange={() => onPatch({ hasMcp: !state.hasMcp })} />
        <span>Has MCP</span>
        <span className="check-n">{pad(shops.filter((shop) => Boolean(shop.mcpUrl)).length)}</span>
      </label>
      <div className="section-head">
        <h2>DFM check</h2>
      </div>
      <label className="check">
        <input
          type="radio"
          name={`dfm-check-${scope}`}
          checked={state.dfmCheck === null}
          onChange={() => onPatch({ dfmCheck: null })}
        />
        <span>Any</span>
        <span className="check-n" />
      </label>
      {DFM_CHECKS.map((item) => (
        <label key={item.id} className="check">
          <input
            type="radio"
            name={`dfm-check-${scope}`}
            checked={state.dfmCheck === item.id}
            onChange={() => onPatch({ dfmCheck: item.id as DfmCheck })}
          />
          <span>{item.label}</span>
          <span className="check-n">{pad(shops.filter((shop) => shop.dfmCheck === item.id).length)}</span>
        </label>
      ))}
      <p className="hint">Prototype availability is separate from a published minimum. MOQ bands count published minimums only. Has MCP keeps shops with a verified live MCP URL.</p>
      {variant === "side" ? (
        <button type="button" className="btn" style={{ marginTop: 12 }} onClick={onReset}>
          Clear filters
        </button>
      ) : null}
    </div>
  );
}

function SpecTable({ rows, claimedIds, onOpen }: { rows: Shop[]; claimedIds: string[]; onOpen: (id: string) => void }) {
  return (
    <div className="sheet-wrap">
      <table className="sheet-table">
        <caption>Fabricator spec table</caption>
        <thead>
          <tr>
            <th>LQ</th>
            <th>Shop</th>
            <th>Place</th>
            <th>Proc</th>
            <th>MOQ</th>
            <th>Lead</th>
            <th>Proto</th>
            <th>DFM</th>
            <th>Kind</th>
            <th>Shortlist</th>
            <th>Batch RFQ</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((shop) => (
            <tr
              key={shop.id}
              tabIndex={0}
              role="button"
              aria-label={`Open ${shop.name}`}
              onClick={() => onOpen(shop.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onOpen(shop.id);
                }
              }}
            >
              <td className="num" data-label="LQ">
                <span>{shop.code}</span>
              </td>
              <td data-label="Shop">
                <span>
                  <Link href={`/shop/${shop.id}`} className="shop-name" onClick={(event) => event.stopPropagation()}>
                    {shop.name}
                  </Link>
                  {claimedIds.includes(shop.id) ? <span className="verified-badge">Claimed & Verified</span> : null}
                  {shop.mcpUrl ? (
                    <>
                      {" "}
                      <span className="claimed-mark">MCP</span>
                    </>
                  ) : null}
                </span>
              </td>
              <td data-label="Place">
                <span>{placeLine(shop)}</span>
              </td>
              <td data-label="Proc">
                <span className="proc">{orderedProcesses(shop.processes).map((id) => processMeta(id).short).join(" · ")}</span>
              </td>
              <td className="num" data-label="MOQ">
                <span>
                  {shop.moqBasis === "classified" ? "Not published" : shop.minMoq}
                </span>
              </td>
              <td data-label="Lead">
                <span className="lead" title={shop.typicalLeadTime}>
                  {leadBand(shop.typicalLeadTime) === "quoted" ? "Ask for quote" : shop.typicalLeadTime.split(/(?<=\.)\s+/)[0]}
                </span>
              </td>
              <td data-label="Proto">
                <span className="flag">{shop.acceptsOneOffPrototypes ? "YES" : "NO"}</span>
              </td>
              <td data-label="DFM">
                <span className="flag">{shop.dfmSupport ? "YES" : "NO"}</span>
              </td>
              <td data-label="Kind">
                <span className="kind">{shop.kind === "network" ? "Network" : "Manufacturer"}</span>
              </td>
              <td data-label="Shortlist" onClick={(event) => event.stopPropagation()}>
                <ShortlistButton shopId={shop.id} quiet />
              </td>
              <td data-label="Batch RFQ" onClick={(event) => event.stopPropagation()}>
                <BatchSelectToggle shopId={shop.id} shopName={shop.name} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

