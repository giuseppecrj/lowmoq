export const APEX_HOST = "lowmoq.org";
export const WWW_HOST = "www.lowmoq.org";

function hostnameOf(hostHeader: string | null | undefined): string {
  return (hostHeader ?? "").split(",")[0]?.trim().split(":")[0]?.toLowerCase() ?? "";
}

export function isWwwHost(...hosts: Array<string | null | undefined>): boolean {
  return hosts.some((host) => hostnameOf(host) === WWW_HOST);
}

/** Permanent apex URL for a www.lowmoq.org request, or null when the host is already canonical. */
export function wwwToApexLocation(
  hostHeader: string | null | undefined,
  pathname: string,
  search = "",
): string | null {
  if (!isWwwHost(hostHeader)) return null;
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const query = !search || search === "?" ? "" : search.startsWith("?") ? search : `?${search}`;
  return `https://${APEX_HOST}${path}${query}`;
}

export function wwwRequestToApexLocation(
  hosts: Array<string | null | undefined>,
  pathname: string,
  search = "",
): string | null {
  if (!isWwwHost(...hosts)) return null;
  return wwwToApexLocation(WWW_HOST, pathname, search);
}

/** 301 target for an incoming Worker or proxy request, or null when the host is already canonical. */
export function apexRedirectFromRequest(request: Request): string | null {
  const url = new URL(request.url);
  return wwwRequestToApexLocation(
    [url.host, request.headers.get("host"), request.headers.get("x-forwarded-host")],
    url.pathname,
    url.search,
  );
}
