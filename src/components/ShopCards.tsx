"use client";

import Link from "next/link";
import {
  hasVerifiedMcp,
  kindLabel,
  leadBand,
  orderedProcesses,
  placeLine,
  processMeta,
  type Shop,
} from "@/lib/catalog";
import type { RfqEmailDraft } from "@/lib/rfq-email";
import { BatchSelectToggle } from "./BatchSelectToggle";
import { RfqMailto } from "./RfqMailto";
import { ShortlistButton } from "./ShortlistButton";

function processLine(shop: Shop): string {
  const labels = orderedProcesses(shop.processes).map((id) => processMeta(id).label);
  if (labels.length <= 2) return labels.join(" · ");
  return `${labels.slice(0, 2).join(" · ")} +${labels.length - 2}`;
}

function leadLine(shop: Shop): string {
  const text = shop.typicalLeadTime.trim();
  if (leadBand(text) === "quoted" || /^quoted\b/i.test(text)) return "Ask for quote";
  const first = text.split(/(?<=\.)\s+/)[0] ?? text;
  return first.length > 52 ? `${first.slice(0, 50).trim()}…` : first;
}

function moqLine(shop: Shop): string {
  if (shop.moqBasis === "classified") return "Not published";
  return String(shop.minMoq);
}

export function ShopCards({
  rows,
  claimedIds = [],
  rfq,
  batchSelect = false,
}: {
  rows: Shop[];
  claimedIds?: string[];
  rfq?: RfqEmailDraft;
  batchSelect?: boolean;
}) {
  return (
    <ul className="phone-cards shop-index">
      {rows.map((shop) => (
        <li key={shop.id}>
          <article className="phone-card shop-entry">
            <Link href={`/shop/${shop.id}`} className="phone-card-hit shop-entry-hit">
              <span className="shop-entry-meta">
                <span className="shop-code">{shop.code}</span>
                <span className="phone-place">
                  {placeLine(shop)}
                </span>
              </span>
              <span className="phone-card-name shop-entry-name">
                <span className="phone-card-title">{shop.name}</span>
                {claimedIds.includes(shop.id) ? <span className="claimed-mark">Claimed</span> : null}
                {hasVerifiedMcp(shop) ? (
                  <>
                    {" "}
                    <span className="claimed-mark">MCP</span>
                  </>
                ) : null}
              </span>
              <span className="shop-entry-kind">{kindLabel(shop)}</span>
              <dl className="shop-entry-specs">
                <div>
                  <dt>Process</dt>
                  <dd>{processLine(shop)}</dd>
                </div>
                <div>
                  <dt>Minimum</dt>
                  <dd>{moqLine(shop)}</dd>
                </div>
                <div>
                  <dt>Lead</dt>
                  <dd>{leadLine(shop)}</dd>
                </div>
                {shop.acceptedFormats?.length ? (
                  <div>
                    <dt>Files</dt>
                    <dd>{shop.acceptedFormats.join(", ")}</dd>
                  </div>
                ) : null}
              </dl>
            </Link>
            <div className="phone-card-action shop-entry-action">
              {shop.rfqEmail ? <RfqMailto className="text-link" shop={shop} draft={rfq} /> : null}
              <ShortlistButton shopId={shop.id} quiet />
              {batchSelect ? <BatchSelectToggle shopId={shop.id} shopName={shop.name} /> : null}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
