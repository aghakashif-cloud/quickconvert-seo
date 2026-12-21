import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Permanently redirects legacy paginated/filtered /blog?page=N and /blog?category=X URLs
 * to the static /blog index while stripping those query parameters (avoids Next.js
 * next.config redirects query-forwarding infinite loop on same-path redirects).
 */
export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  if (
    url.pathname === "/blog" &&
    (url.searchParams.has("page") || url.searchParams.has("category"))
  ) {
    const cleanUrl = url.clone();
    cleanUrl.searchParams.delete("page");
    cleanUrl.searchParams.delete("category");
    return NextResponse.redirect(cleanUrl, 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/blog"],
};
