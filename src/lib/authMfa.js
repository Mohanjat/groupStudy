import { signIn, verifyMfaLogin } from "@/lib/auth-actions-client";

export const loginWithMfa = (email, password) => signIn({ email, password });
export const continueMfa = (challenge, code) => verifyMfaLogin({ challenge: challenge.mfa_session_token, code });
export const loginWithSocial = (provider, returnTo) => {
  if (provider !== "google") return Promise.reject(new Error("Only Google sign-in is currently configured."));
  window.location.assign(`/api/auth/google?returnTo=${encodeURIComponent(returnTo || "/")}`);
  return Promise.resolve();
};
export const loginWithGoogle = (returnTo) => loginWithSocial("google", returnTo);
