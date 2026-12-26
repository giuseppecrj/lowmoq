"use client";

import { useEffect, useState } from "react";
import { BATCH_RFQ_MAX } from "@/lib/batch-rfq";
import { readBatchSelection, subscribeBatchSelection, toggleBatchSelection } from "@/lib/batch-select";

export function BatchSelectToggle({ shopId, shopName }: { shopId: string; shopName: string }) {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIds(readBatchSelection());
    sync();
    return subscribeBatchSelection(sync);
  }, []);

  const on = ids.includes(shopId);
  const blocked = !on && ids.length >= BATCH_RFQ_MAX;

  return (
    <label className="check batch-select">
      <input
        type="checkbox"
        checked={on}
        disabled={blocked}
        aria-label={on ? `Remove ${shopName} from batch RFQ` : `Add ${shopName} to batch RFQ`}
        onChange={(event) => {
          event.stopPropagation();
          toggleBatchSelection(shopId);
        }}
        onClick={(event) => event.stopPropagation()}
      />
      <span>Batch RFQ</span>
    </label>
  );
}
