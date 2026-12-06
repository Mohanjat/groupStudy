import { confirmTotpSetup, disableTotp, getTotpStatus, signIn, startTotpSetup, verifyMfaLogin } from "@/lib/auth-actions-client";

export function mfaSession(challenge) {
  return {
    verify: async (code) => {
      const result = await verifyMfaLogin({ challenge: challenge.mfa_session_token, code });
      if (!result.ok) throw new Error(result.error);
      return { access_token: "http-only-session" };
    },
    status: async () => ({ methods: (await getTotpStatus()).enabled ? ["totp"] : [], phone_hint: "" }),
    setupAuthenticator: startTotpSetup,
    confirmAuthenticator: async (code) => { const result = await confirmTotpSetup({ code }); if (!result.ok) throw new Error(result.error); return { ok: true }; },
    removeMethod: async (_method, code) => { const result = await disableTotp({ code }); if (!result.ok) throw new Error(result.error); return { ok: true }; },
    sendSignInCode: async () => { throw new Error("Text message verification is unavailable. Use an authenticator app."); },
    sendProofCode: async () => { throw new Error("Text message verification is unavailable. Use an authenticator app."); },
    sendPhoneCode: async () => { throw new Error("Text message verification is unavailable. Use an authenticator app."); },
    confirmPhone: async () => { throw new Error("Text message verification is unavailable. Use an authenticator app."); },
  };
}

export function finishSignIn(_token, returnTo = "/") { window.location.assign(returnTo || "/"); }
export async function resumeMfa() { return null; }
export async function signInToManageMfa(email, password) {
  const result = await signIn({ email, password });
  if (result.mfa_required) return mfaSession(result);
  throw new Error("You are signed in. Use the account security controls to enable two-factor authentication.");
}
export async function loadSignInOptions() { return { name: "FocusCrew", auth_config: { enable_google_login: true, enable_microsoft_login: false, enable_facebook_login: false, enable_apple_login: false } }; }
export async function signInWithProvider(provider, returnTo) {
  if (provider !== "google") throw new Error(`${provider} sign-in is not configured.`);
  window.location.assign(`/api/auth/google?returnTo=${encodeURIComponent(returnTo || "/")}`);
}
