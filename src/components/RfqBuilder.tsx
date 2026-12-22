"use client";

import { useEffect, useMemo, useState } from "react";
import { OutboundLink } from "@/components/OutboundLink";
import {
  EMPTY_RFQ,
  buildRfqText,
  readRfqContext,
  readRfqDraft,
  writeRfqDraft,
  type RfqDraft,
} from "@/lib/buyer";
import { PROCESSES, moqLabel, processMeta, publishedMoq, type ProcessId, type Shop } from "@/lib/catalog";

function processIdFromLabel(label: string): ProcessId | null {
  const needle = label.trim().toLowerCase();
  const found = PROCESSES.find((item) => item.id === needle || item.label.toLowerCase() === needle);
  return found?.id ?? null;
}

function matches(shop: Shop, process: ProcessId | null, quantity: number | null): boolean {
  if (shop.kind !== "floor") return false;
  if (process && !shop.processes.includes(process)) return false;
  if (quantity) {
    const floor = publishedMoq(shop);
    if (floor != null && floor > quantity) return false;
  }
  return true;
}

export function RfqBuilder({
  shops,
  catalog,
  heading = "Build RFQ",
}: {
  shops: Shop[];
  catalog?: Shop[];
  heading?: string;
}) {
  const pool = catalog ?? shops;
  const [draft, setDraft] = useState<RfqDraft>(EMPTY_RFQ);
  const [picked, setPicked] = useState<string[]>([]);
  const [packetIds, setPacketIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [bad, setBad] = useState(false);
  const processId = processIdFromLabel(draft.process);
  const quantity = /^\d+$/.test(draft.quantity.trim()) ? Number(draft.quantity.trim()) : null;
  const choices = useMemo(
    () => pool.filter((shop) => matches(shop, processId, quantity)).sort((a, b) => a.name.localeCompare(b.name, "en")),
    [pool, processId, quantity],
  );
  const packets = packetIds.map((id) => pool.find((shop) => shop.id === id)).filter((shop) => shop != null);

  useEffect(() => {
    const saved = readRfqDraft();
    const context = readRfqContext();
    const seed = shops.find((shop) => shop.kind === "floor");
    const process = context.process || saved?.process || (seed ? processMeta(seed.processes[0]).label : "");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the saved RFQ draft
    setDraft({
      ...EMPTY_RFQ,
      ...saved,
      process,
      quantity: context.quantity || saved?.quantity || "",
    });
    setPicked(shops.filter((shop) => shop.kind === "floor").slice(0, 3).map((shop) => shop.id));
    setReady(true);
  }, [shops]);

  useEffect(() => {
    if (ready) writeRfqDraft(draft);
  }, [draft, ready]);

  function set<K extends keyof RfqDraft>(key: K, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function toggle(id: string) {
    setPicked((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 3) return current;
      return [...current, id];
    });
  }

  async function copy(body: string) {
    try {
      await navigator.clipboard.writeText(body);
      setStatus("Copied.");
      setBad(false);
    } catch {
      setStatus("Select the text and copy it.");
      setBad(true);
    }
  }

  async function generate() {
    setBad(false);
    setStatus("");
    if (!processId || !draft.material.trim() || !quantity || !draft.followOnQty.trim() || !draft.notes.trim() || !draft.cadReady || !draft.shipDate.trim()) {
      setBad(true);
      setStatus("Fill process, material, quantity, annual repeat volume, tolerance or finish, CAD ready, and target date.");
      return;
    }
    const chosen = picked
      .map((id) => choices.find((shop) => shop.id === id))
      .filter((shop) => shop != null);
    if (chosen.length < 1) {
      setBad(true);
      setStatus("Pick up to three matching direct shops.");
      return;
    }
    setPacketIds(chosen.map((shop) => shop.id));
    try {
      const response = await fetch("/api/rfq", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          process: processId,
          material: draft.material,
          quantity: draft.quantity,
          repeatVolume: draft.followOnQty,
          toleranceFinish: draft.notes,
          cadReady: draft.cadReady,
          targetDate: draft.shipDate,
          buyerEmail: draft.buyerEmail,
          shopSlugs: chosen.map((shop) => shop.id),
          notes: draft.buyerNotes,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setBad(true);
        setStatus(payload?.error || "Could not log the RFQ packet. The copy is still here.");
        return;
      }
      setStatus("Packet ready. Copy it or open a mail draft. LOWMOQ does not email the shop.");
    } catch {
      setBad(true);
      setStatus("Could not log the RFQ packet. The copy is still here.");
    }
  }

  return (
    <section className="rfq-builder">
      {heading ? <h2 className="kicker">{heading}</h2> : null}
      <p className="fine">Five fields make the packet quote-ready. Pick up to three direct shops. Nothing is emailed for you.</p>
      <div className="rfq-grid">
        <label>
          <span>Process</span>
          <select value={processId ?? ""} onChange={(event) => set("process", event.target.value ? processMeta(event.target.value as ProcessId).label : "")}>
            <option value="">Select</option>
            {PROCESSES.map((process) => (
              <option key={process.id} value={process.id}>
                {process.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Material / alloy</span>
          <input value={draft.material} onChange={(event) => set("material", event.target.value)} />
        </label>
        <label>
          <span>Quantity</span>
          <input inputMode="numeric" value={draft.quantity} onChange={(event) => set("quantity", event.target.value)} />
        </label>
        <label>
          <span>Annual repeat volume</span>
          <input value={draft.followOnQty} onChange={(event) => set("followOnQty", event.target.value)} />
        </label>
        <label>
          <span>CAD ready (STEP/DXF)</span>
          <select value={draft.cadReady} onChange={(event) => set("cadReady", event.target.value)}>
            <option value="">Select</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <label>
          <span>Target delivery date</span>
          <input type="date" value={draft.shipDate} onChange={(event) => set("shipDate", event.target.value)} />
        </label>
      </div>
      <label className="rfq-notes">
        <span>Tolerance / finish</span>
        <textarea value={draft.notes} onChange={(event) => set("notes", event.target.value)} rows={3} />
      </label>
      <div className="rfq-grid">
        <label>
          <span>Buyer email <span className="optional">optional</span></span>
          <input type="email" value={draft.buyerEmail} onChange={(event) => set("buyerEmail", event.target.value)} />
        </label>
        <label>
          <span>Notes <span className="optional">optional</span></span>
          <input value={draft.buyerNotes} onChange={(event) => set("buyerNotes", event.target.value)} />
        </label>
      </div>
      <fieldset className="rfq-pick">
        <legend>Matching direct shops</legend>
        {choices.length === 0 ? <p className="fine">No direct shop publishes this process at that quantity.</p> : null}
        {choices.slice(0, 12).map((shop) => (
          <label key={shop.id} className="check">
            <input type="checkbox" checked={picked.includes(shop.id)} onChange={() => toggle(shop.id)} />
            <span>
              {shop.name} · {moqLabel(shop)}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="rfq-actions">
        <button type="button" className="btn btn-signal" onClick={() => void generate()}>
          Generate & log RFQ packet
        </button>
      </div>
      {packets.map((shop) => {
        const text = buildRfqText(draft, shop);
        const mailto = `mailto:?subject=${encodeURIComponent(`RFQ for ${shop.name}`)}&body=${encodeURIComponent(text)}`;
        return (
          <article key={shop.id} className="rfq-packet">
            <h3>{shop.name}</h3>
            <pre className="checklist">{text}</pre>
            <div className="shop-actions">
              <button type="button" className="btn" onClick={() => void copy(text)}>
                Copy packet
              </button>
              <a className="btn" href={mailto}>
                Open mail draft
              </a>
              <OutboundLink className="btn" shopSlug={shop.id} href={shop.websiteUrl}>
                Visit shop website
              </OutboundLink>
            </div>
          </article>
        );
      })}
      {status ? (
        <p className={bad ? "status bad" : "status"} role="status">
          {status}
        </p>
      ) : null}
    </section>
  );
}
