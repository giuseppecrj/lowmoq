"use client";

import { useEffect, useState } from "react";
import { readShortlist, subscribeShortlist, toggleShortlist } from "@/lib/shortlist";

export function ShortlistButton({ shopId, quiet = false }: { shopId: string; quiet?: boolean }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const sync = () => setOn(readShortlist().includes(shopId));
    sync();
    return subscribeShortlist(sync);
  }, [shopId]);

  return (
    <button
      type="button"
      className={quiet ? "text-link shortlist-btn" : "btn shortlist-btn"}
      aria-pressed={on}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleShortlist(shopId);
      }}
    >
      {on ? "Shortlisted" : "Shortlist"}
    </button>
  );
}
