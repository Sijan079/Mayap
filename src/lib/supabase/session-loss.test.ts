import assert from "node:assert/strict";
import { describeSessionLoss } from "./session-loss.ts";

export function runSessionLossTests() {
  const authCookie = "sb-njfadnikjxzwwappjbkd-auth-token";

  // A visitor with no session cookie is not a lost session.
  assert.equal(describeSessionLoss({ cookieNames: ["theme"], authenticated: false, error: null, pathname: "/w/youth" }), null);

  // A signed-in request is not a lost session.
  assert.equal(describeSessionLoss({ cookieNames: [authCookie], authenticated: true, error: null, pathname: "/w/youth" }), null);

  // A session cookie that no longer authenticates is logged with the Supabase reason.
  const lost = describeSessionLoss({
    cookieNames: [`${authCookie}.0`, `${authCookie}.1`],
    authenticated: false,
    error: { name: "AuthApiError", code: "refresh_token_already_used", status: 400, message: "Invalid Refresh Token: Already Used" },
    pathname: "/w/youth/people",
  });
  assert.deepEqual(lost, {
    event: "auth.session_lost",
    pathname: "/w/youth/people",
    reason: "refresh_token_already_used",
    status: 400,
    errorName: "AuthApiError",
    message: "Invalid Refresh Token: Already Used",
  });

  // No error but no claims still gets a reason, so the log line is never ambiguous.
  assert.equal(describeSessionLoss({ cookieNames: [authCookie], authenticated: false, error: null, pathname: "/workspaces" })?.reason, "no_claims");

  // The log never carries tokens or emails, and messages are kept short.
  const noisy = describeSessionLoss({
    cookieNames: [authCookie],
    authenticated: false,
    error: { message: `Bearer eyJhbGciOi.abc.def for someone@example.com ${"x".repeat(400)}` },
    pathname: "/w/youth",
  });
  assert.ok(noisy);
  assert.ok(!noisy.message.includes("eyJhbGciOi"), "tokens must be redacted");
  assert.ok(!noisy.message.includes("someone@example.com"), "emails must be redacted");
  assert.ok(noisy.message.length <= 200, "message must be capped");
  assert.equal(noisy.reason, "unknown_error");
}
