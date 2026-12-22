const KEY = "lowmoq-shortlist";
const EVENT = "lowmoq-shortlist";

export function readShortlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string").slice(0, 40);
  } catch {
    return [];
  }
}

export function writeShortlist(ids: string[]): void {
  const unique = [...new Set(ids)].slice(0, 40);
  window.localStorage.setItem(KEY, JSON.stringify(unique));
  window.dispatchEvent(new Event(EVENT));
}

export function toggleShortlist(id: string): string[] {
  const current = readShortlist();
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  writeShortlist(next);
  return next;
}

export function subscribeShortlist(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
