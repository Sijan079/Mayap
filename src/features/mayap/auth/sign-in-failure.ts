import { redact } from "../../../lib/supabase/session-loss.ts";

// Why coming back from an email link or Google did not sign the person in: what the page says, and what the log keeps.
export type SignInFailure = "link_expired" | "other_browser" | "failed";

type AuthError = { name?: string; code?: string; status?: number; message?: string };

const FAILURES: Record<string, SignInFailure> = {
  // Supabase signs in only the browser that asked for the link: it holds a one-time key for it.
  pkce_code_verifier_not_found: "other_browser",
  bad_code_verifier: "other_browser",
  // Supabase gives the same reason for a link that is too old and one that was already opened.
  otp_expired: "link_expired",
  flow_state_expired: "link_expired",
  flow_state_not_found: "link_expired",
};

// params is the address Supabase sent the person back to; error is what it said when the code was used.
export function describeSignInFailure({ params, error }: { params: URLSearchParams; error: AuthError | null }) {
  const given = error ? error.code || "unknown_error" : params.get("error_code") || params.get("error") || "missing_code";
  const reason = /^[a-z0-9_]{1,60}$/.test(given) ? given : "unknown_error";
  const failure = Object.hasOwn(FAILURES, reason) ? FAILURES[reason] : "failed";
  return {
    failure,
    log: {
      event: "auth.sign_in_failed" as const,
      failure,
      reason,
      ...(error?.status ? { status: error.status } : {}),
      ...(error?.name ? { errorName: error.name } : {}),
      message: redact((error ? error.message : params.get("error_description")) ?? ""),
    },
  };
}

export function readSignInFailure(value: string | undefined): SignInFailure | null {
  if (!value) return null;
  return value === "link_expired" || value === "other_browser" ? value : "failed";
}
