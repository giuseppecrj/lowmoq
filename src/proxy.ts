import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { notesToBlogLocation } from "@/lib/blog-redirect";
import { canonicalMalformedPath } from "@/lib/malformed-path";

export function proxy(request: NextRequest) {
  const blogTarget = notesToBlogLocation(request.nextUrl.pathname, request.nextUrl.search);
  if (blogTarget) return NextResponse.redirect(new URL(blogTarget, request.url), 301);
  const target = canonicalMalformedPath(request.nextUrl.pathname, request.nextUrl.search);
  if (!target) return NextResponse.next();
  return NextResponse.redirect(new URL(target, request.url), 308);
}

export const config = {
  matcher: ["/shop/:path*", "/notes", "/notes/:path*", "/blog/:path*"],
};
