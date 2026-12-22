"use client";

import { useEffect, useRef, useState } from "react";
import { shops } from "@/data/shops";
import { moqLabel, orderedProcesses, placeLine, processMeta, prototypeLabel } from "@/lib/catalog";
import { readShortlist, subscribeShortlist, toggleShortlist, writeShortlist } from "@/lib/shortlist";
import { Modal } from "./Modal";
import { OutboundLink } from "./OutboundLink";
import { RfqBuilder } from "./RfqBuilder";

const ROWS: { label: string; value: (shop: (typeof shops)[number]) => string }[] = [
  { label: "Minimum order", value: (shop) => moqLabel(shop) },
  { label: "Lead time", value: (shop) => shop.typicalLeadTime },
  { label: "Processes", value: (shop) => orderedProcesses(shop.processes).map((id) => processMeta(id).label).join(", ") },
  { label: "Materials", value: (shop) => shop.materials.join(", ") },
  { label: "DFM", value: (shop) => (shop.dfmSupport ? "DFM feedback" : "Not listed") },
  { label: "Prototypes", value: (shop) => prototypeLabel(shop) },
  { label: "Location", value: (shop) => placeLine(shop) },
];

export function ShortlistBar() {
  const [ids, setIds] = useState<string[]>([]);
  const [panel, setPanel] = useState<"compare" | "rfq" | null>(null);
  const compareRef = useRef<HTMLButtonElement>(null);
  const rfqRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => setIds(readShortlist());
    sync();
    return subscribeShortlist(sync);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("has-shortlist", ids.length > 0);
    return () => document.body.classList.remove("has-shortlist");
  }, [ids.length]);

  const picked = ids.map((id) => shops.find((shop) => shop.id === id)).filter((shop) => shop != null);
  const compared = picked.slice(0, 4);
  if (picked.length === 0) return null;

  function close() {
    const which = panel;
    setPanel(null);
    window.setTimeout(() => {
      if (which === "compare") compareRef.current?.focus();
      if (which === "rfq") rfqRef.current?.focus();
    }, 0);
  }

  return (
    <>
      <div className="shortlist-bar" role="region" aria-label="Shortlist">
        <span>Shortlist ({picked.length})</span>
        <button ref={compareRef} type="button" className="btn" onClick={() => setPanel("compare")}>
          Compare
        </button>
        <button ref={rfqRef} type="button" className="btn btn-signal" onClick={() => setPanel("rfq")}>
          Build RFQ
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            writeShortlist([]);
            setPanel(null);
          }}
        >
          Clear
        </button>
      </div>
      <Modal open={panel === "compare"} title="Compare" onClose={close} wide>
        {picked.length > 4 ? <p className="fine">Showing the first 4 shortlisted shops.</p> : null}
        <div className="compare-scroll">
          <table className="compare-matrix">
            <thead>
              <tr>
                <th scope="col">Spec</th>
                {compared.map((shop) => (
                  <th key={shop.id} scope="col">
                    {shop.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {compared.map((shop) => (
                    <td key={shop.id}>{row.value(shop)}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row">Website</th>
                {compared.map((shop) => (
                  <td key={shop.id}>
                    <OutboundLink shopSlug={shop.id} href={shop.websiteUrl}>
                      Visit shop website
                    </OutboundLink>
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Actions</th>
                {compared.map((shop) => (
                  <td key={shop.id}>
                    <button type="button" className="btn" onClick={() => toggleShortlist(shop.id)}>
                      Remove
                    </button>
                    <button type="button" className="btn" onClick={() => setPanel("rfq")}>
                      Build RFQ
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
      <Modal open={panel === "rfq"} title="Build RFQ" onClose={close} wide>
        <RfqBuilder shops={picked} catalog={shops} />
      </Modal>
    </>
  );
}
