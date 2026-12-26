import { BATCH_RFQ_MAX } from "./batch-rfq";

const KEY = "lowmoq-batch-rfq";
const EVENT = "lowmoq-batch-rfq";

function canUseSession(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
  } catch {
    return false;
  }
}

export function readBatchSelection(): string[] {
  if (!canUseSession()) return [];
  try {
    const raw = window.sessionStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0).slice(0, BATCH_RFQ_MAX);
  } catch {
    return [];
  }
}

export function writeBatchSelection(ids: string[]): void {
  if (!canUseSession()) return;
  const unique = [...new Set(ids.filter((id) => id.trim()))].slice(0, BATCH_RFQ_MAX);
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(unique));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Private mode or blocked storage: keep the in-memory UI usable.
  }
}

export function toggleBatchSelection(id: string): string[] {
  const current = readBatchSelection();
  if (current.includes(id)) {
    const next = current.filter((item) => item !== id);
    writeBatchSelection(next);
    return next;
  }
  if (current.length >= BATCH_RFQ_MAX) return current;
  const next = [...current, id];
  writeBatchSelection(next);
  return next;
}

export function subscribeBatchSelection(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
  };
}

const DRAFT_KEY = "lowmoq-batch-rfq-draft";

export function readBatchDraft(): unknown {
  if (!canUseSession()) return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

export function writeBatchDraft(draft: unknown): void {
  if (!canUseSession()) return;
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore quota or private-mode failures.
  }
}
