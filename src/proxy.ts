import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const BLOCKED = new Set([
  "/agents.md",
  "/design.md",
  "/readme.md",
  "/AGENTS.md",
  "/DESIGN.md",
  "/README.md",
]);

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const lower = path.toLowerCase();

  if (
    BLOCKED.has(path) ||
    BLOCKED.has(lower) ||
    lower.endsWith("/agents.md") ||
    lower.endsWith("/design.md")
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  response.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "media-src 'self' blob: data:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  );
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|demo/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp3)$).*)",
  ],
};
