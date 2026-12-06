"use client";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/AuthContext";
import { confirmTotpSetup, disableTotp, getTotpStatus, startTotpSetup, verifyPendingMfa } from "@/lib/auth-actions-client";
import { sanitizeReturnTo } from "@/lib/authReturnTo";

export function MfaPage() {
  const router = useRouter(); const { user, isLoadingAuth } = useAuth();
  const [enabled, setEnabled] = useState(false); const [secret, setSecret] = useState(""); const [code, setCode] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [returnTo, setReturnTo] = useState("/");
  const [pendingChallenge, setPendingChallenge] = useState(false);
  useEffect(() => { const params = new URLSearchParams(window.location.search); setReturnTo(sanitizeReturnTo(params.get("returnTo"))); setPendingChallenge(params.get("challenge") === "1"); }, []);
  useEffect(() => { if (user) getTotpStatus().then((value) => setEnabled(value.enabled)).catch((err) => setError(err.message)); }, [user]);
  async function enable() { setBusy(true); setError(""); try { const result = await startTotpSetup(); setSecret(result.secret_formatted); } catch (err) { setError(err.message); } finally { setBusy(false); } }
  async function confirm(e) { e.preventDefault(); setBusy(true); setError(""); try { const result = await confirmTotpSetup({ code }); if (!result.ok) throw new Error(result.error); setEnabled(true); setSecret(""); setCode(""); } catch (err) { setError(err.message); } finally { setBusy(false); } }
  async function disableMfa(e) { e.preventDefault(); setBusy(true); setError(""); try { const result = await disableTotp({ code }); if (!result.ok) throw new Error(result.error); setEnabled(false); setCode(""); } catch (err) { setError(err.message); } finally { setBusy(false); } }
  async function verifyPending(e) { e.preventDefault(); setBusy(true); setError(""); try { const result = await verifyPendingMfa({ code }); if (!result.ok) throw new Error(result.error); window.location.assign(returnTo); } catch (err) { setError(err.message); setCode(""); setBusy(false); } }
  if (isLoadingAuth) return <div className="grid min-h-screen place-items-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!user && pendingChallenge) return <AuthLayout icon={ShieldCheck} title="Verify your identity" subtitle="Enter the code from your authenticator app to finish signing in."><AuthError>{error}</AuthError><form onSubmit={verifyPending} className="space-y-4"><div className="space-y-2"><Label htmlFor="pending-code">Authenticator code</Label><Input id="pending-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required /></div><SubmitButton busy={busy} busyLabel="Verifying...">Verify and continue</SubmitButton></form></AuthLayout>;
  if (!user) return <AuthLayout icon={ShieldCheck} title="Two-factor authentication" subtitle="Sign in to manage your security settings"><AuthLink to="/login">Sign in</AuthLink></AuthLayout>;
  return <AuthLayout icon={ShieldCheck} title="Two-factor authentication" subtitle="Protect your account with a time-based authenticator code.">
    <AuthError>{error}</AuthError>
    {enabled ? <form onSubmit={disableMfa} className="space-y-4"><p className="rounded-lg border border-border p-3 text-sm">Authenticator app is enabled for {user.email}.</p><div className="space-y-2"><Label htmlFor="disable-code">Current authenticator code</Label><Input id="disable-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required /></div><SubmitButton busy={busy} busyLabel="Disabling...">Disable authenticator</SubmitButton></form> : secret ? <form onSubmit={confirm} className="space-y-4"><p className="text-sm text-muted-foreground">Add this setup key to your authenticator app, then enter the six-digit code it shows.</p><code className="block break-all rounded-lg border border-border bg-secondary p-3 text-center font-mono text-sm">{secret}</code><div className="space-y-2"><Label htmlFor="setup-code">Authenticator code</Label><Input id="setup-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required /></div><SubmitButton busy={busy} busyLabel="Verifying...">Enable authenticator</SubmitButton></form> : <div className="space-y-4"><p className="text-sm text-muted-foreground">Use an authenticator app such as Google Authenticator, Duo, or 1Password.</p><Button className="h-12 w-full" disabled={busy} onClick={enable}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Set up authenticator app</Button></div>}
    <div className="mt-6 text-center"><button type="button" onClick={() => router.back()} className="text-sm text-muted-foreground hover:underline">Back</button></div>
  </AuthLayout>;
}
