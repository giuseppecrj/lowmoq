import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { notesToBlogLocation } from "@/lib/blog-redirect";
import { wwwRequestToApexLocation } from "@/lib/host-redirect";
import { canonicalMalformedPath } from "@/lib/malformed-path";

export function proxy(request: NextRequest) {
  const apex = wwwRequestToApexLocation(
    [
      request.headers.get("host"),
      request.headers.get("x-forwarded-host"),
      request.nextUrl.host,
      new URL(request.url).host,
    ],
    request.nextUrl.pathname,
    request.nextUrl.search,
  );
  if (apex) return NextResponse.redirect(apex, 301);

  const blogTarget = notesToBlogLocation(request.nextUrl.pathname, request.nextUrl.search);
  if (blogTarget) return NextResponse.redirect(new URL(blogTarget, request.url), 301);
  const target = canonicalMalformedPath(request.nextUrl.pathname, request.nextUrl.search);
  if (!target) return NextResponse.next();
  return NextResponse.redirect(new URL(target, request.url), 308);
}

export const config = {
  matcher: ["/", "/((?!_next/static|_next/image|favicon.ico|favicon.svg).*)"],
};
