import assert from "node:assert/strict";
import { firstName, parseLastAccount, providerFor } from "./last-account.ts";

export function runLastAccountTests() {
  assert.equal(parseLastAccount(null), null);
  assert.equal(parseLastAccount("not json"), null);
  assert.equal(parseLastAccount(JSON.stringify({ email: "no-at-sign" })), null);

  const google = parseLastAccount(JSON.stringify({ email: "maria@example.com", name: "Maria Santos", avatarUrl: "https://lh3.googleusercontent.com/a/x", provider: "google" }));
  assert.deepEqual(google, { email: "maria@example.com", name: "Maria Santos", avatarUrl: "https://lh3.googleusercontent.com/a/x", provider: "google" });
  assert.equal(firstName(google!), "Maria");

  // Anything but an https picture is dropped, and unknown providers fall back to email.
  const odd = parseLastAccount(JSON.stringify({ email: "paolo@example.com", avatarUrl: "javascript:alert(1)", provider: "facebook" }));
  assert.equal(odd?.avatarUrl, null);
  assert.equal(odd?.provider, "email");
  assert.equal(firstName(odd!), "paolo");

  // Email first, Google linked later: still Google, so "Continue as" does not send an email link.
  assert.equal(providerFor({ app_metadata: { provider: "email" }, identities: [{ provider: "email" }, { provider: "google" }] }), "google");
  assert.equal(providerFor({ app_metadata: { provider: "email" }, identities: [{ provider: "email" }] }), "email");
  assert.equal(providerFor({ app_metadata: { provider: "google" } }), "google");
  assert.equal(providerFor({}), "email");
}
