import { NextResponse, type NextRequest } from "next/server";

/**
 * TEMPORARY: only for /placeholder-test?csp=1. Applies a strict style-src CSP
 * with a per-request nonce so we can check the provider's inline <style>.
 */
export function proxy(request: NextRequest) {
  if (request.nextUrl.searchParams.get("csp") !== "1") {
    return NextResponse.next();
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = `style-src 'self' 'nonce-${nonce}'`;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: "/placeholder-test",
};
