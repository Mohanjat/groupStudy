import {
  confirmTotpSetup as confirmTotpSetupAction,
  disableTotp as disableTotpAction,
  getTotpStatus as getTotpStatusAction,
  registerAccount as registerAccountAction,
  requestPasswordReset as requestPasswordResetAction,
  resendRegistrationCode as resendRegistrationCodeAction,
  resetPassword as resetPasswordAction,
  signIn as signInAction,
  signOut as signOutAction,
  startTotpSetup as startTotpSetupAction,
  verifyMfaLogin as verifyMfaLoginAction,
  verifyPendingMfa as verifyPendingMfaAction,
  verifyRegistration as verifyRegistrationAction,
} from "@db/auth/actions";
import { traceCall } from "@db/debug/logger";

export const registerAccount = (input) => traceCall("auth-action", "registerAccount", input, () => registerAccountAction(input));
export const resendRegistrationCode = (input) => traceCall("auth-action", "resendRegistrationCode", input, () => resendRegistrationCodeAction(input));
export const verifyRegistration = (input) => traceCall("auth-action", "verifyRegistration", input, () => verifyRegistrationAction(input));
export const signIn = (input) => traceCall("auth-action", "signIn", input, () => signInAction(input));
export const signOut = () => traceCall("auth-action", "signOut", undefined, () => signOutAction());
export const requestPasswordReset = (input) => traceCall("auth-action", "requestPasswordReset", input, () => requestPasswordResetAction(input));
export const resetPassword = (input) => traceCall("auth-action", "resetPassword", input, () => resetPasswordAction(input));
export const verifyMfaLogin = (input) => traceCall("auth-action", "verifyMfaLogin", input, () => verifyMfaLoginAction(input));
export const verifyPendingMfa = (input) => traceCall("auth-action", "verifyPendingMfa", input, () => verifyPendingMfaAction(input));
export const startTotpSetup = () => traceCall("auth-action", "startTotpSetup", undefined, () => startTotpSetupAction());
export const confirmTotpSetup = (input) => traceCall("auth-action", "confirmTotpSetup", input, () => confirmTotpSetupAction(input));
export const disableTotp = (input) => traceCall("auth-action", "disableTotp", input, () => disableTotpAction(input));
export const getTotpStatus = () => traceCall("auth-action", "getTotpStatus", undefined, () => getTotpStatusAction());
