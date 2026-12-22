import { canonicalMalformedPath } from "./malformed-path";

function decodePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname.replace(/%26/gi, "&");
  }
}

function withSearch(path: string, search: string): string {
  if (!search || search === "?") return path;
  return `${path}${search.startsWith("?") ? search : `?${search}`}`;
}

/** Permanent destination for a legacy `/notes` URL, or null when the path is not under `/notes`. */
export function notesToBlogLocation(pathname: string, search = ""): string | null {
  const path = decodePath(pathname).replace(/\/+$/, "") || "/";
  if (path === "/notes") return withSearch("/blog", search);
  if (!path.startsWith("/notes/")) return null;

  const rest = path.slice("/notes/".length);
  if (!rest) return withSearch("/blog", search);

  const malformed = canonicalMalformedPath(`/notes/${rest}`, search);
  if (malformed) {
    const queryIndex = malformed.indexOf("?");
    const clean = queryIndex === -1 ? malformed : malformed.slice(0, queryIndex);
    const glued = queryIndex === -1 ? "" : malformed.slice(queryIndex);
    const slug = clean.slice("/notes/".length);
    return glued ? `/blog/${slug}${glued}` : withSearch(`/blog/${slug}`, search);
  }

  return withSearch(`/blog/${rest}`, search);
}

export function notesRedirectResponse(request: Request): Response {
  const url = new URL(request.url);
  const location = notesToBlogLocation(url.pathname, url.search) ?? withSearch("/blog", url.search);
  return new Response(null, {
    status: 301,
    headers: { Location: location },
  });
}
