import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isGlobalApiPathForProxy, isPublicPathForProxy } from "./lib/proxy-paths.ts";

export function runProxyTests() {
  assert.equal(isPublicPathForProxy("/"), true);
  assert.equal(isPublicPathForProxy("/login"), true);
  assert.equal(isPublicPathForProxy("/api/auth/login"), true);
  assert.equal(isPublicPathForProxy("/captions/live/00000000-0000-4000-8000-000000000000"), true);
  assert.equal(isPublicPathForProxy("/api/captions/live/00000000-0000-4000-8000-000000000000"), true);
  assert.equal(isPublicPathForProxy("/c/angeles-city-bible-church"), false); // the public site was removed
  assert.equal(isPublicPathForProxy("/cx/anything"), false);
  assert.equal(isPublicPathForProxy("/api/workspaces/church/caption-sessions"), false);
  assert.equal(isPublicPathForProxy("/api/health"), false);
  assert.equal(isGlobalApiPathForProxy("/api/health"), true);
  assert.equal(isGlobalApiPathForProxy("/api/health/details"), false);
  assert.equal(isGlobalApiPathForProxy("/api/workspace-requests"), true);
  assert.equal(isGlobalApiPathForProxy("/api/workspace-requests/1"), false);
  assert.equal(isGlobalApiPathForProxy("/api/admin/workspace-requests"), true);
  assert.equal(isGlobalApiPathForProxy("/api/admin/users"), false);
  assert.equal(isPublicPathForProxy("/api/internal/formatter-cleanup"), false);
  assert.equal(isPublicPathForProxy("/api/internal/keep-alive"), true);
  assert.equal(isPublicPathForProxy("/mockups/purple-editorial-signal.png"), true);
  assert.equal(isPublicPathForProxy("/mockups/isms/08-material.png"), true);
  assert.equal(isPublicPathForProxy("/api/pap/uploads"), false);
  assert.equal(isPublicPathForProxy("/api/pap/uploads/abc123/download"), false);

  // Phones fetch the install files without cookies, so a redirect to /login would block installing.
  for (const path of ["/manifest.webmanifest", "/icon.png", "/icons/icon-192.png", "/icons/apple-touch-icon.png", "/brand/google-g.svg"]) {
    assert.equal(isPublicPathForProxy(path), true, `${path} must be public`);
  }
  assert.equal(isPublicPathForProxy("/iconsx/secret"), false);
  assert.equal(isPublicPathForProxy("/workspaces"), false);

  const proxySource = readFileSync(new URL("./proxy.ts", import.meta.url), "utf8");
  assert.ok(
    proxySource.indexOf("if (isPublicPathForProxy(request.nextUrl.pathname))") <
      proxySource.indexOf("const session = await updateSession(request, response)"),
    "public paths must bypass remote session validation",
  );
}
