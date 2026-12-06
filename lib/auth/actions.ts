"use server";

import { randomInt, randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@db/db/mongodb";
import { z } from "zod";
import { createSession, clearSession, digestToken, getPendingMfa, clearPendingMfa } from "@db/auth/session";
import { sendEmail } from "@db/auth/email";
import { newTotpSecret, verifyTotp } from "@db/auth/totp";
import { registerSchema, loginSchema, codeSchema } from "@db/validations/auth";
import { User } from "@models/index";

function hash(value: string) { return createHash("sha256").update(value).digest("hex"); }

export async function registerAccount(input: unknown) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    if (parsed.error.issues.some((issue) => issue.path[0] === "password")) {
      throw new Error("Password must be at least 10 characters and no more than 128 characters.");
    }
    if (parsed.error.issues.some((issue) => issue.path[0] === "email")) {
      throw new Error("Enter a valid email address.");
    }
    throw new Error("Please check your details and try again.");
  }
  const data = parsed.data;
  await connectToDatabase();
  const existing = await User.findOne({ email: data.email });
  if (existing?.email_verified) throw new Error("An account with that email already exists.");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const user = existing || await User.create({ email: data.email, full_name: data.fullName || data.email.split("@")[0], password_hash: await bcrypt.hash(data.password, 12), email_verified: false });
  user.password_hash = await bcrypt.hash(data.password, 12); user.verification_hash = hash(code); user.verification_expires = new Date(Date.now() + 15 * 60_000); user.verification_attempts = 0; user.verification_sent_at = new Date(); await user.save();
  await sendEmail(data.email, "Verify your FocusCrew account", `Your verification code is ${code}. It expires in 15 minutes.`);
  return { ok: true };
}

export async function resendRegistrationCode(input: unknown) {
  const { email } = registerSchema.pick({ email: true }).parse(input); await connectToDatabase();
  const user = await User.findOne({ email, email_verified: false });
  if (user) {
    if (user.verification_sent_at && Date.now() - user.verification_sent_at.getTime() < 30_000) return { ok: true };
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    user.verification_hash = hash(code); user.verification_expires = new Date(Date.now() + 15 * 60_000); user.verification_attempts = 0; user.verification_sent_at = new Date(); await user.save();
    await sendEmail(email, "Your FocusCrew verification code", `Your new verification code is ${code}. It expires in 15 minutes.`);
  }
  return { ok: true };
}

export async function verifyRegistration(input: unknown) {
  const { email, code } = codeSchema.parse(input);
  await connectToDatabase();
  const user = await User.findOneAndUpdate({ email, verification_hash: hash(code), verification_expires: { $gt: new Date() }, verification_attempts: { $lt: 5 }, email_verified: false }, { $set: { email_verified: true, verification_attempts: 0 }, $unset: { verification_hash: 1, verification_expires: 1 } }, { new: true });
  if (!user) await User.updateOne({ email, email_verified: false, verification_expires: { $gt: new Date() } }, { $inc: { verification_attempts: 1 } });
  if (!user) return { ok: false, error: "That code is invalid or has expired." };
  await createSession(String(user._id));
  return { ok: true };
}

export async function signIn(input: unknown) {
  const data = loginSchema.parse(input);
  await connectToDatabase();
  const user = await User.findOne({ email: data.email }).select("+password_hash");
  if (!user || (user.login_locked_until && user.login_locked_until.getTime() > Date.now())) return { ok: false, error: "Email or password is incorrect." };
  if (!(await bcrypt.compare(data.password, user.password_hash))) {
    const attempts = (user.login_attempts || 0) + 1;
    await User.updateOne({ _id: user._id }, { $set: attempts >= 8 ? { login_attempts: 0, login_locked_until: new Date(Date.now() + 15 * 60_000) } : { login_attempts: attempts } });
    return { ok: false, error: "Email or password is incorrect." };
  }
  await User.updateOne({ _id: user._id }, { $set: { login_attempts: 0 }, $unset: { login_locked_until: 1 } });
  if (!user.email_verified) return { ok: false, error: "Please verify your email before signing in." };
  if (user.mfa_enabled) {
    const challenge = randomBytes(32).toString("hex"); user.mfa_challenge_hash = digestToken(challenge); user.mfa_challenge_expires = new Date(Date.now() + 5 * 60_000); user.mfa_attempts = 0; await user.save();
    return { ok: true, mfa_required: true, mfa_session_token: challenge, next_step: "verify", mfa_methods: ["totp"] };
  }
  await createSession(String(user._id));
  return { ok: true };
}

export async function signOut() { await clearSession(); revalidatePath("/"); return { ok: true }; }

export async function requestPasswordReset(input: unknown) {
  const { email } = codeSchema.pick({ email: true }).parse(input);
  await connectToDatabase();
  const user = await User.findOne({ email });
  if (user) {
    if (user.reset_requested_at && Date.now() - user.reset_requested_at.getTime() < 60_000) return { ok: true };
    const token = randomBytes(32).toString("hex");
    user.reset_hash = digestToken(token);
    user.reset_expires = new Date(Date.now() + 30 * 60_000);
    user.reset_requested_at = new Date();
    await user.save();
    const origin = process.env.NEXTAUTH_URL;
    if (!origin) throw new Error("NEXTAUTH_URL is required to send password reset links.");
    await sendEmail(email, "Reset your FocusCrew password", `Reset your password: ${new URL(`/reset-password?token=${token}`, origin).toString()}`);
  }
  return { ok: true };
}

export async function resetPassword(input: unknown) {
  const data = zResetSchema.parse(input);
  await connectToDatabase();
  const user = await User.findOneAndUpdate({ reset_hash: digestToken(data.token), reset_expires: { $gt: new Date() } }, { $set: { password_hash: await bcrypt.hash(data.password, 12), email_verified: true }, $inc: { session_version: 1 }, $unset: { reset_hash: 1, reset_expires: 1, mfa_challenge_hash: 1, mfa_challenge_expires: 1, password_setup_required: 1 } }, { new: true });
  return user ? { ok: true } : { ok: false, error: "This reset link is invalid or expired." };
}

export async function verifyMfaLogin(input: unknown) {
  const data = z.object({ challenge: z.string().min(32).max(128), code: z.string().regex(/^\d{6}$/) }).parse(input);
  await connectToDatabase(); const user = await User.findOne({ mfa_challenge_hash: digestToken(data.challenge), mfa_challenge_expires: { $gt: new Date() }, mfa_attempts: { $lt: 5 } }).select("+mfa_secret +mfa_challenge_hash +mfa_challenge_expires");
  if (!user) return { ok: false, error: "That authenticator code is invalid or the challenge expired." };
  if (!user.mfa_secret || !verifyTotp(user.mfa_secret, data.code)) { await User.updateOne({ _id: user._id }, { $inc: { mfa_attempts: 1 } }); return { ok: false, error: "That authenticator code is invalid." }; }
  user.mfa_challenge_hash = undefined; user.mfa_challenge_expires = undefined; await user.save(); await createSession(String(user._id)); return { ok: true };
}
export async function verifyPendingMfa(input: unknown) {
  const token = await getPendingMfa(); if (!token) return { ok: false, error: "That sign-in challenge has expired. Please sign in again." };
  const result = await verifyMfaLogin({ challenge: token, ...(input as { code?: string }) });
  if (result.ok) await clearPendingMfa();
  return result;
}

async function signedInUser() {
  const { getCurrentUser } = await import("@db/auth/session"); const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in again."); await connectToDatabase(); return user;
}
export async function startTotpSetup() {
  const user = await signedInUser(); const secret = newTotpSecret();
  await User.updateOne({ _id: user.id }, { $set: { mfa_secret: secret, mfa_enabled: false } });
  return { secret, secret_formatted: secret.match(/.{1,4}/g)?.join(" ") || secret, otpauth_url: `otpauth://totp/FocusCrew:${encodeURIComponent(user.email)}?secret=${secret}&issuer=FocusCrew` };
}
export async function confirmTotpSetup(input: unknown) {
  const { code } = z.object({ code: z.string().regex(/^\d{6}$/) }).parse(input); const user = await signedInUser();
  const account = await User.findById(user.id).select("+mfa_secret"); if (!account?.mfa_secret || !verifyTotp(account.mfa_secret, code)) return { ok: false, error: "That authenticator code is invalid." };
  account.mfa_enabled = true; await account.save(); return { ok: true };
}
export async function disableTotp(input: unknown) {
  const { code } = z.object({ code: z.string().regex(/^\d{6}$/) }).parse(input); const user = await signedInUser();
  const account = await User.findById(user.id).select("+mfa_secret"); if (!account?.mfa_secret || !verifyTotp(account.mfa_secret, code)) return { ok: false, error: "That authenticator code is invalid." };
  account.mfa_enabled = false; account.mfa_secret = undefined; await account.save(); return { ok: true };
}
export async function getTotpStatus() { const user = await signedInUser(); const account = await User.findById(user.id).select("mfa_enabled").lean(); return { enabled: Boolean(account?.mfa_enabled) }; }

const zResetSchema = z.object({ token: z.string().min(32).max(128), password: z.string().min(10).max(128) });
