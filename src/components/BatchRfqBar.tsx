"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { shopsFromSelection, BatchRfqDrawer } from "@/components/BatchRfqDrawer";
import { Modal } from "@/components/Modal";
import { readBatchSelection, subscribeBatchSelection, writeBatchSelection } from "@/lib/batch-select";

function batchPath(pathname: string): boolean {
  return pathname === "/" || pathname.startsWith("/process/");
}

export function BatchRfqBar() {
  const pathname = usePathname() ?? "";
  const [ids, setIds] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const onPage = batchPath(pathname);
  const selected = shopsFromSelection(ids);

  useEffect(() => {
    const sync = () => setIds(readBatchSelection());
    sync();
    return subscribeBatchSelection(sync);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("has-batch-rfq", onPage && selected.length > 0);
    return () => document.body.classList.remove("has-batch-rfq");
  }, [onPage, selected.length]);

  if (!onPage || selected.length === 0) return null;

  function close() {
    setOpen(false);
    window.setTimeout(() => openRef.current?.focus(), 0);
  }

  const countLabel = selected.length === 1 ? "1 shop selected" : `${selected.length} shops selected`;

  return (
    <>
      <div className="batch-rfq-bar" role="region" aria-label="Batch RFQ" hidden={open}>
        <button ref={openRef} type="button" className="btn btn-signal" onClick={() => setOpen(true)}>
          {countLabel} · Open batch RFQ
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            writeBatchSelection([]);
            setOpen(false);
          }}
        >
          Clear
        </button>
      </div>
      <Modal open={open && onPage} title="Batch RFQ" onClose={close} wide>
        <BatchRfqDrawer selected={selected} pathname={pathname} />
      </Modal>
    </>
  );
}
