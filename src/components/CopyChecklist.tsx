"use client";

import { useState } from "react";

export function CopyChecklist({
  text,
  copyLabel = "Copy checklist",
  quiet = false,
}: {
  text: string;
  copyLabel?: string;
  quiet?: boolean;
}) {
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied.");
    } catch {
      setStatus("Select the text and copy it.");
    }
  }

  return (
    <div className={quiet ? "copy-quiet" : "shop-actions"}>
      <button type="button" className={quiet ? "text-link" : "btn"} onClick={() => void copy()}>
        {status === "Copied." ? "Copied" : copyLabel}
      </button>
      {status && status !== "Copied." ? (
        <p className="status" role="status">
          {status}
        </p>
      ) : status ? (
        <span className="sr-only" role="status">
          {status}
        </span>
      ) : null}
    </div>
  );
}
