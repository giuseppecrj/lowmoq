"use client";

import { buildRfqEmail, type RfqEmailDraft } from "@/lib/rfq-email";
import type { Shop } from "@/lib/catalog";

export function trackRfqMailto(shopSlug: string, mailtoUrl: string) {
  const sourcePath = `${window.location.pathname}${window.location.search}`.slice(0, 200);
  const processFilter = new URLSearchParams(window.location.search).get("process") ?? "";
  const body = JSON.stringify({
    shopSlug,
    sourcePath,
    processFilter,
    targetUrl: mailtoUrl.slice(0, 500),
    source: "rfq_mailto",
  });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon("/api/track/click", blob)) {
      void fetch("/api/track/click", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
      });
    }
  } catch {
    // Mail client still opens if the beacon is unavailable.
  }
}

export function RfqMailto({
  shop,
  draft,
  className,
  children = "Email RFQ",
}: {
  shop: Shop;
  draft?: RfqEmailDraft;
  className?: string;
  children?: React.ReactNode;
}) {
  const email = buildRfqEmail(shop, draft);
  if (!email.mailtoUrl) return null;
  return (
    <a className={className} href={email.mailtoUrl} onClick={() => trackRfqMailto(shop.id, email.mailtoUrl)}>
      {children}
    </a>
  );
}
