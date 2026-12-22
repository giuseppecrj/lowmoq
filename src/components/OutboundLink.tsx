"use client";

import { withUtm } from "@/lib/outbound";

export function OutboundLink({
  shopSlug,
  href,
  className,
  children,
}: {
  shopSlug: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const tagged = withUtm(href, "directory");

  function track() {
    const sourcePath = `${window.location.pathname}${window.location.search}`.slice(0, 200);
    const processFilter = new URLSearchParams(window.location.search).get("process") ?? "";
    const body = JSON.stringify({
      shopSlug,
      sourcePath,
      processFilter,
      targetUrl: tagged,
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
      // Navigation continues even if the beacon is unavailable.
    }
  }

  return (
    <a className={className} href={tagged} target="_blank" rel="noreferrer" onClick={track}>
      {children}
    </a>
  );
}
