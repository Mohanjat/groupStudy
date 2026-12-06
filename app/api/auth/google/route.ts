import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@db/db/mongodb";
import { createSession, getCurrentUser, setPendingMfa } from "@db/auth/session";
import { User } from "@models/index";
import { sanitizeReturnTo } from "@/lib/authReturnTo";
import { debugLog } from "@db/debug/logger";

const STATE_COOKIE = "focuscrew_oauth_state";
const RETURN_COOKIE = "focuscrew_oauth_return";
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url); const code = searchParams.get("code"); const state = searchParams.get("state");
  debugLog("http", "request", { method: "GET", path: "/api/auth/google", query: Object.fromEntries(searchParams.entries()) });
  if (code) return callback(request, code, state);
  const clientId = process.env.GOOGLE_CLIENT_ID; const origin = process.env.NEXTAUTH_URL || new URL(request.url).origin;
  if (!clientId) return NextResponse.redirect(new URL("/login?error=google_not_configured", origin));
  const currentUser = await getCurrentUser(); if (currentUser) return NextResponse.redirect(new URL("/dashboard", origin));
  const nonce = randomBytes(32).toString("base64url"); const returnTo = sanitizeReturnTo(searchParams.get("returnTo"), origin);
  const redirectUri = new URL("/api/auth/google", origin).toString();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "openid email profile", state: nonce, prompt: "select_account" }).toString();
  const response = NextResponse.redirect(url); const secure = process.env.NODE_ENV === "production";
  response.cookies.set(STATE_COOKIE, nonce, { httpOnly: true, secure, sameSite: "lax", path: "/api/auth/google", maxAge: 600 });
  response.cookies.set(RETURN_COOKIE, returnTo, { httpOnly: true, secure, sameSite: "lax", path: "/api/auth/google", maxAge: 600 });
  return response;
}
async function callback(request: NextRequest, code: string, state: string | null) {
  const origin = process.env.NEXTAUTH_URL || new URL(request.url).origin; const response = NextResponse.redirect(new URL("/login?error=oauth", origin));
  const expected = request.cookies.get(STATE_COOKIE)?.value; const clientId = process.env.GOOGLE_CLIENT_ID; const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!expected || !state || expected !== state || !clientId || !clientSecret) return response;
  try {
    const redirectUri = new URL("/api/auth/google", origin).toString();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }), cache: "no-store" });
    if (!tokenResponse.ok) return response;
    const token = await tokenResponse.json() as { access_token?: string };
    if (!token.access_token) return response;
    const userResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store" });
    if (!userResponse.ok) return response;
    const identity = await userResponse.json() as { email?: string; name?: string; verified_email?: boolean };
    if (!identity.email || !identity.verified_email) return response;
    await connectToDatabase();
    let user = await User.findOne({ email: identity.email.toLowerCase() });
    if (!user) user = await User.create({ email: identity.email.toLowerCase(), full_name: identity.name || "", password_hash: await bcrypt.hash(randomBytes(48).toString("hex"), 12), email_verified: true });
    const returnTo = sanitizeReturnTo(request.cookies.get(RETURN_COOKIE)?.value, origin);
    if (user.mfa_enabled) {
      const challenge = randomBytes(32).toString("hex");
      user.mfa_challenge_hash = createHash("sha256").update(challenge).digest("hex"); user.mfa_challenge_expires = new Date(Date.now() + 5 * 60_000); user.mfa_attempts = 0; await user.save();
      const mfaResponse = NextResponse.redirect(new URL(`/mfa?challenge=1&returnTo=${encodeURIComponent(returnTo)}`, origin));
      await setPendingMfa(challenge);
      mfaResponse.cookies.set(STATE_COOKIE, "", { path: "/api/auth/google", maxAge: 0 }); mfaResponse.cookies.set(RETURN_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
      return mfaResponse;
    }
    await createSession(String(user._id));
    const success = NextResponse.redirect(new URL(returnTo, origin));
    success.cookies.set(STATE_COOKIE, "", { path: "/api/auth/google", maxAge: 0 }); success.cookies.set(RETURN_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
    return success;
  } catch (error) {
    debugLog("auth-google", "callback.error", { error });
    return response;
  }
}
