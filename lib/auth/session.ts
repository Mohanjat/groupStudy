import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { connectToDatabase } from "@db/db/mongodb";
import { User } from "@models/index";
import { debugLog } from "@db/debug/logger";

const COOKIE = "focuscrew_session";
const MFA_COOKIE = "focuscrew_pending_mfa";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
function signingKey() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("NEXTAUTH_SECRET must contain at least 32 characters.");
  return new TextEncoder().encode(secret);
}
export function digestToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export async function createSession(userId: string) {
  await connectToDatabase();
  const user = await User.findById(userId).select("session_version").lean();
  if (!user) throw new Error("Account not found.");
  const token = await new SignJWT({ sub: userId, sv: user.session_version }).setProtectedHeader({ alg: "HS256" })
    .setIssuedAt().setExpirationTime(`${SESSION_SECONDS}s`).sign(signingKey());
  const store = await cookies();
  store.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_SECONDS });
}
export async function clearSession() {
  const store = await cookies();
  store.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}
export async function setPendingMfa(token: string) {
  const store = await cookies();
  store.set(MFA_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 300 });
}
export async function getPendingMfa() { return (await cookies()).get(MFA_COOKIE)?.value || null; }
export async function clearPendingMfa() {
  const store = await cookies();
  store.set(MFA_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}
export async function getCurrentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) {
    debugLog("auth-session", "session.cookie_missing");
    return null;
  }
  const key = signingKey();
  let subject: string | undefined; let sessionVersion: unknown;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    subject = payload.sub; sessionVersion = payload.sv;
  } catch {
    debugLog("auth-session", "session.jwt_invalid");
    return null;
  }
  await connectToDatabase();
  const user = await User.findById(subject).select("email full_name role email_verified session_version").lean();
  if (!user) {
    debugLog("auth-session", "session.user_missing", { userId: subject });
    return null;
  }
  if (!user.email_verified) {
    debugLog("auth-session", "session.email_unverified", { userId: subject });
    return null;
  }
  if (sessionVersion !== user.session_version) {
    debugLog("auth-session", "session.version_mismatch", { tokenVersion: sessionVersion, currentVersion: user.session_version });
    return null;
  }
  debugLog("auth-session", "session.valid", { userId: String(user._id) });
  return { id: String(user._id), email: user.email, full_name: user.full_name, role: user.role };
}
