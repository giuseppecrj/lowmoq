import { notesRedirectResponse } from "@/lib/blog-redirect";

export function GET(request: Request) {
  return notesRedirectResponse(request);
}

export function HEAD(request: Request) {
  return notesRedirectResponse(request);
}
