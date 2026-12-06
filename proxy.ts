import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

const protectedRoute = (pathname: string) => ["/dashboard", "/sessions", "/calendar", "/goals", "/groups", "/feed", "/leaderboard", "/analytics", "/profile", "/notifications", "/onboarding"].some((route) => pathname === route || pathname.startsWith(`${route}/`));

export async function proxy(request: NextRequest) {
  if (!protectedRoute(request.nextUrl.pathname)) return NextResponse.next();
  const token = request.cookies.get("focuscrew_session")?.value;
  const secret = process.env.NEXTAUTH_SECRET;
  if (token && secret && secret.length >= 32) {
    try { await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] }); return NextResponse.next(); }
    catch { /* The layout performs the final session and user lookup. */ }
  }
  const returnTo = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  return NextResponse.redirect(new URL(`/login?returnTo=${encodeURIComponent(returnTo)}`, request.url));
}

export const config = { matcher: ["/dashboard/:path*", "/sessions/:path*", "/calendar/:path*", "/goals/:path*", "/groups/:path*", "/feed/:path*", "/leaderboard/:path*", "/analytics/:path*", "/profile/:path*", "/notifications/:path*", "/onboarding/:path*"] };
