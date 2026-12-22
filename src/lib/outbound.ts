export type UtmMedium = "directory" | "agent";

export function withUtm(href: string, medium: UtmMedium): string {
  try {
    const url = new URL(href);
    if (url.protocol !== "https:" && url.protocol !== "http:") return href;
    url.searchParams.set("utm_source", "lowmoq");
    url.searchParams.set("utm_medium", medium);
    return url.toString();
  } catch {
    return href;
  }
}

export function sameShopHost(target: string, website: string): boolean {
  try {
    const left = new URL(target);
    const right = new URL(website);
    const host = (value: string) => value.toLowerCase().replace(/^www\./, "");
    return left.protocol === "https:" && host(left.hostname) === host(right.hostname);
  } catch {
    return false;
  }
}
