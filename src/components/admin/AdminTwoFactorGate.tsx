import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { sendAdminCode, verifyAdminCode } from "@/services/admin-two-factor";
import { errorBoxCls, inputCls, submitBtnCls } from "@/pages/auth/auth-styles";

/**
 * Second sign-in step of the admin console, shown by AdminLayout until this
 * session has entered the code. The code is emailed to the approvers, not to
 * the person signing in: they ask an approver to read it out.
 */
export function AdminTwoFactorGate({
  email,
  onVerified,
}: {
  email: string | null;
  onVerified: () => void;
}) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const started = useRef(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [approvers, setApprovers] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function requestCode(resend: boolean) {
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      const res = await sendAdminCode(resend);
      if (!("challengeId" in res)) {
        // Switched off on the server (ADMIN_TWO_FACTOR=off).
        onVerified();
        return;
      }
      setChallengeId(res.challengeId);
      setApprovers(res.approvers);
      setCooldown(res.retryAfter);
      if (resend && res.sent) {
        setCode("");
        setNotice("A new code was sent. The previous one no longer works.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send the sign-in code.");
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void requestCode(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- send once on mount
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!challengeId) return;
    setVerifying(true);
    setError(null);
    setNotice(null);
    try {
      await verifyAdminCode(challengeId, code);
      onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't check the code.");
      setVerifying(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  const sentTo = approvers.length ? approvers.join(" and ") : "the account owners";

  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[26rem] rounded-2xl border border-border bg-background p-6 shadow-lg">
        <div className="mb-5 flex items-start gap-3">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-border text-foreground">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-xl font-semibold leading-tight text-foreground">
              Admin sign-in approval
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {challengeId
                ? `A 6-digit code was emailed to ${sentTo}. Ask them for it to finish signing in.`
                : "Emailing a sign-in code to the account owners…"}
            </p>
            {email && (
              <p className="mt-2 text-xs text-muted-foreground">
                Signing in as <span className="text-foreground">{email}</span>
              </p>
            )}
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            required
            autoFocus
            placeholder="123456"
            aria-label="Sign-in code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={`${inputCls} text-center font-mono text-lg tracking-[0.4em]`}
            disabled={!challengeId || verifying}
          />

          {error && <div className={errorBoxCls}>{error}</div>}
          {notice && <p className="text-xs text-muted-foreground">{notice}</p>}

          <button type="submit" className={submitBtnCls} disabled={!challengeId || verifying || code.trim().length < 6}>
            {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
            Verify and continue
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <button
            type="button"
            onClick={() => void requestCode(true)}
            disabled={sending || cooldown > 0}
            className="underline-offset-2 hover:underline disabled:opacity-60 disabled:no-underline"
          >
            {sending ? "Sending…" : cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="underline-offset-2 hover:underline"
          >
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}
