import assert from "node:assert/strict";
import { getAuthCallbackRecoveryUrl, getAuthRedirectUrl, safeNextPath } from "./auth-redirect.ts";

export function runAuthRedirectTests() {
  // Only same-site paths survive. A backslash or control character is read as a slash by browsers.
  assert.equal(safeNextPath("/w/church/people?x=1"), "/w/church/people?x=1");
  for (const bad of [null, undefined, "", "https://evil.com", "//evil.com", "/\\evil.com", "/\\\\evil.com", "/\t/evil.com", "/\n/evil.com", "evil.com"]) {
    assert.equal(safeNextPath(bad), "/workspaces", String(bad));
  }

  assert.equal(
    getAuthRedirectUrl("http://localhost:3000", "/workspaces"),
    "http://localhost:3000/auth/callback?next=%2Fworkspaces",
  );

  assert.equal(
    getAuthCallbackRecoveryUrl("https://sndev-worship-flow.vercel.app/?code=oauth-code"),
    "https://sndev-worship-flow.vercel.app/auth/callback?code=oauth-code",
  );
  assert.equal(
    getAuthCallbackRecoveryUrl("https://sndev-worship-flow.vercel.app/?utm_source=test"),
    null,
  );
  assert.equal(
    getAuthCallbackRecoveryUrl("https://sndev-worship-flow.vercel.app/login?code=oauth-code"),
    null,
  );
}
