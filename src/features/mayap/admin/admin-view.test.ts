import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REQUEST_TABS, parseRequestTab, requestDate } from "./admin-view.ts";

function source(...segments: string[]) {
  return readFileSync(join(process.cwd(), "src", ...segments), "utf8");
}

export function runPlatformAdminTests() {
  assert.deepEqual(REQUEST_TABS.map((tab) => [tab.id, tab.status, tab.label]), [
    ["pending", "PENDING", "Pending"],
    ["approved", "APPROVED", "Approved"],
    ["rejected", "REJECTED", "Not approved"],
  ]);
  assert.equal(parseRequestTab("approved"), "APPROVED");
  assert.equal(parseRequestTab("rejected"), "REJECTED");
  assert.equal(parseRequestTab("pending"), "PENDING");
  // Anything unknown falls back to Pending: the status is never passed through from the caller.
  assert.equal(parseRequestTab("DELETE"), "PENDING");
  assert.equal(parseRequestTab(null), "PENDING");
  assert.equal(parseRequestTab("PENDING"), "PENDING");
  assert.equal(requestDate(new Date("2026-12-20T10:00:00.000Z")), "Dec 20");

  // The check is a stored flag, not a name or an email in the code.
  const guard = source("lib", "platform-admin.ts");
  assert.match(guard, /requireAuthenticatedUser\(\)/);
  assert.match(guard, /user\.isPlatformAdmin/);
  assert.match(guard, /WorkspaceAuthorizationError\(403/);
  assert.doesNotMatch(guard, /@[a-z0-9-]+\.(com|org|net)/i);

  // Both the screen and the route check it themselves, and the route only reads.
  const route = source("app", "api", "admin", "workspace-requests", "route.ts");
  assert.match(route, /requirePlatformAdmin\(\)/);
  assert.doesNotMatch(route, /export async function (POST|PUT|PATCH|DELETE)/);
  assert.match(source("app", "admin", "page.tsx"), /requirePlatformAdmin\(\)/);

  // Only the fields the screen shows are read, never the requester's other data.
  const queries = source("features", "mayap", "admin", "request-queries.ts");
  assert.doesNotMatch(queries, /authProviderId/);
  assert.match(queries, /requester: \{ select: \{ email: true, displayName: true \} \}/);

  assert.match(readFileSync(join(process.cwd(), "prisma", "schema.prisma"), "utf8"), /isPlatformAdmin\s+Boolean\s+@default\(false\)/);
}
