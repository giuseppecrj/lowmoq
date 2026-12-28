"use client";

import Link from "next/link";
import { OutboundLink } from "./OutboundLink";
import { useEffect, useRef, useState } from "react";
import {
  buyerSummary,
  kindLabel,
  leadFacts,
  moqLabel,
  orderedProcesses,
  placeLine,
  processMeta,
  prototypeLabel,
  regionMeta,
  verifiedLabel,
  type Shop,
} from "@/lib/catalog";
import { rfqChecklist } from "@/lib/rfq";

export function ShopSheet({ shop, claimed = false, onClose }: { shop: Shop; claimed?: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const checklist = rfqChecklist(shop);

  useEffect(() => {
    const node = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    if (node && !node.open) node.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      document.body.style.overflow = overflow;
      if (node?.open) node.close();
      previous?.focus?.();
    };
  }, [shop.id]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(checklist);
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
    window.setTimeout(() => setCopied("idle"), 1800);
  }

  return (
    <dialog
      ref={ref}
      className="sheet-dialog"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <aside className="sheet">
        <div className="sheet-head">
          <div>
            <p className="kicker">{placeLine(shop)}</p>
            <h2 id="sheet-title">
              {shop.name}
              {claimed ? <span className="verified-badge">Claimed</span> : null}
            </h2>
          </div>
          <button type="button" className="btn" data-autofocus onClick={onClose}>
            Close
          </button>
        </div>

        <div className="sheet-body">
          <dl className="spec-list">
            <div className="spec-row">
              <dt>Kind</dt>
              <dd>{kindLabel(shop)}</dd>
            </div>
            <div className="spec-row">
              <dt>Region</dt>
              <dd>{shop.region ? regionMeta(shop.region).label : "Not published"}</dd>
            </div>
            {shop.address ? (
              <div className="spec-row">
                <dt>Address</dt>
                <dd>{shop.address}</dd>
              </div>
            ) : null}
            <div className="spec-row">
              <dt>Minimum order</dt>
              <dd>{shop.moqBasis === "published" ? `Published minimum: ${shop.minMoq}` : "Not published. Ask the shop."}</dd>
            </div>
            <div className="spec-row">
              <dt>Prototypes</dt>
              <dd>{prototypeLabel(shop)}</dd>
            </div>
            <div className="spec-row">
              <dt>DFM</dt>
              <dd>{shop.dfmSupport ? "DFM feedback" : "Not listed"}</dd>
            </div>
            {leadFacts(shop.typicalLeadTime).map((fact) => (
              <div className="spec-row" key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
            {shop.tolerance ? (
              <div className="spec-row">
                <dt>Tolerance</dt>
                <dd>{shop.tolerance}</dd>
              </div>
            ) : null}
            <div className="spec-row">
              <dt>Processes</dt>
              <dd>
                <ul className="process-list">
                  {orderedProcesses(shop.processes).map((id) => {
                    const meta = processMeta(id);
                    return (
                      <li key={id}>
                        {meta.label}
                        <span>{meta.short}</span>
                      </li>
                    );
                  })}
                </ul>
              </dd>
            </div>
            <div className="spec-row">
              <dt>Materials</dt>
              <dd>{shop.materials.join(", ")}</dd>
            </div>
            <div className="spec-row">
              <dt>Source checked</dt>
              <dd>{verifiedLabel(shop.lastVerified)}</dd>
            </div>
          </dl>

          <p className="notes">{buyerSummary(shop.notes, 600)}</p>
          <p className="phone-moq">{moqLabel(shop)}</p>

          <p className="kicker" style={{ marginTop: 18 }}>
            RFQ checklist
          </p>
          <pre className="checklist">{checklist}</pre>
        </div>
        <div className="sheet-dock">
          <button type="button" className="btn btn-signal" onClick={copy}>
            {copied === "copied" ? "Copied" : copied === "failed" ? "Select the text" : "Copy RFQ checklist"}
          </button>
          <OutboundLink className="btn" shopSlug={shop.id} href={shop.websiteUrl}>
            Visit shop website
          </OutboundLink>
          <Link className="btn" href={`/shop/${shop.id}`}>
            Full page
          </Link>
        </div>
      </aside>
    </dialog>
  );
}
