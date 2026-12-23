import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isSameOriginRequest } from "../../../lib/same-origin.ts";

export function runAdminSameOriginTests() {
  const ok = (secFetchSite: string | null, origin: string | null) => isSameOriginRequest({ secFetchSite, origin, host: "app.example.com" });
  assert.equal(ok("same-origin", "https://app.example.com"), true);
  assert.equal(ok("none", null), true);
  assert.equal(ok(null, null), true);
  assert.equal(ok("cross-site", null), false);
  assert.equal(ok("same-site", null), false);
  assert.equal(ok(null, "https://evil.example.net"), false);
  assert.equal(ok("same-origin", "https://app.example.com.evil.net"), false);
  assert.equal(ok(null, "not a url"), false);

  // Every route that changes something checks it before anything else.
  const routes = [
    ["workspace-requests", "[id]", "approve"],
    ["workspace-requests", "[id]", "reject"],
    ["workspaces", "[id]", "activate"],
    ["workspaces", "[id]", "deactivate"],
    ["workspaces", "[id]"],
  ];
  for (const parts of routes) {
    const source = readFileSync(join(process.cwd(), "src", "app", "api", "admin", ...parts, "route.ts"), "utf8");
    assert.ok(source.indexOf("requireSameOrigin(request)") !== -1 && source.indexOf("requireSameOrigin(request)") < source.indexOf("requirePlatformAdmin()"), parts.join("/"));
  }
}
