import { isAxiosError } from "axios";
import { getApi, postApi } from "@/services/api";

/**
 * The admin console's second sign-in step (backend lib/auth/admin-two-factor):
 * after the password, a 6-digit code is emailed to the approvers - not to the
 * person signing in - and the staff API refuses this session until it is entered.
 */
export type AdminTwoFactorStatus = { required: boolean; verified: boolean };

export type AdminCodeRequest =
  | { required: false }
  | { challengeId: string; sent: boolean; retryAfter: number; approvers: string[] };

export async function getAdminTwoFactorStatus(): Promise<AdminTwoFactorStatus> {
  try {
    return await getApi<AdminTwoFactorStatus>("/api/admin/2fa/status");
  } catch (e) {
    // An API that doesn't have these routes yet (console deployed first): no
    // step to pass. Once it does, the API enforces the step on its own.
    if (isAxiosError(e) && e.response?.status === 404) return { required: false, verified: true };
    throw e;
  }
}

/** Without `resend` an already-sent, still-valid code is kept (no new email). */
export function sendAdminCode(resend = false): Promise<AdminCodeRequest> {
  return postApi<AdminCodeRequest>("/api/admin/2fa/send", { resend });
}

export function verifyAdminCode(challengeId: string, code: string): Promise<{ ok: true }> {
  return postApi<{ ok: true }>("/api/admin/2fa/verify", { challenge_id: challengeId, code });
}
