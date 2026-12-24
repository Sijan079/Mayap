import assert from "node:assert/strict";
import { describeSignInFailure, readSignInFailure } from "./sign-in-failure.ts";

export function runSignInFailureTests() {
  const none = new URLSearchParams();

  // The browser that asked for the link holds a key. Any other browser is told so, not that time ran out.
  for (const code of ["pkce_code_verifier_not_found", "bad_code_verifier"]) {
    assert.equal(describeSignInFailure({ params: none, error: { code } }).failure, "other_browser", code);
  }

  // Supabase sends a used or old link back with its reason in the address.
  const old = describeSignInFailure({ params: new URLSearchParams("error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"), error: null });
  assert.deepEqual(old, {
    failure: "link_expired",
    log: { event: "auth.sign_in_failed", failure: "link_expired", reason: "otp_expired", message: "Email link is invalid or has expired" },
  });
  assert.equal(describeSignInFailure({ params: none, error: { code: "flow_state_expired" } }).failure, "link_expired");

  // Google cancelled, Supabase down, or nothing said: none of these is an expired link.
  assert.equal(describeSignInFailure({ params: new URLSearchParams("error=access_denied"), error: null }).failure, "failed");
  assert.equal(describeSignInFailure({ params: none, error: { name: "AuthRetryableFetchError", status: 503, message: "fetch failed" } }).failure, "failed");
  assert.equal(describeSignInFailure({ params: none, error: null }).log.reason, "missing_code");

  // The address can be typed by anyone, so the log keeps it short and holds no emails, tokens or odd codes.
  const { log } = describeSignInFailure({ params: new URLSearchParams({ error_code: "someone@example.com", error_description: `Bearer abc for someone@example.com ${"x".repeat(400)}` }), error: null });
  assert.doesNotMatch(JSON.stringify(log), /someone@example\.com|Bearer abc/);
  assert.equal(log.reason, "unknown_error");
  assert.ok(log.message.length <= 200);

  // The sign-in page reads the failure from its own address. Links sent before this change still say something true.
  assert.equal(readSignInFailure("other_browser"), "other_browser");
  assert.equal(readSignInFailure("auth_callback_failed"), "failed");
  assert.equal(readSignInFailure(undefined), null);
}
