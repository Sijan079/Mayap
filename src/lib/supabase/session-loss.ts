// Describes why a request that carried a Supabase session cookie was not signed in, so the
// "signed out after about a day" bug can be traced from server logs. Never logs tokens or emails.

type SessionError = {
  name?: string;
  code?: string;
  status?: number;
  message?: string;
};

export type SessionLossRecord = {
  event: "auth.session_lost";
  pathname: string;
  reason: string;
  status?: number;
  errorName?: string;
  message: string;
};

const AUTH_COOKIE = /^sb-.+-auth-token(\.\d+)?$/;

export function redact(value: string) {
  return value
    .replace(/\bBearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(/\beyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*\.[A-Za-z0-9_-]*/g, "[REDACTED_TOKEN]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
    .slice(0, 200);
}

export function describeSessionLoss(input: {
  cookieNames: string[];
  authenticated: boolean;
  error: SessionError | null;
  pathname: string;
}): SessionLossRecord | null {
  if (input.authenticated) return null;
  if (!input.cookieNames.some((name) => AUTH_COOKIE.test(name))) return null;

  const { error } = input;
  return {
    event: "auth.session_lost",
    pathname: input.pathname,
    reason: error ? error.code || "unknown_error" : "no_claims",
    ...(error?.status ? { status: error.status } : {}),
    ...(error?.name ? { errorName: error.name } : {}),
    message: redact(error?.message || ""),
  };
}
