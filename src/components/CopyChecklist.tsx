"use client";

import { useState } from "react";

export function CopyChecklist({ text }: { text: string }) {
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
    <div className="shop-actions">
      <button type="button" className="btn" onClick={() => void copy()}>
        Copy checklist
      </button>
      {status ? (
        <p className="status" role="status">
          {status}
        </p>
      ) : null}
    </div>
  );
}
