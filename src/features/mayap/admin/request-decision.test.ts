import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isGlobalApiPathForProxy } from "../../../lib/proxy-paths.ts";
import { pickSlug } from "./request-decision.ts";

function source(...segments: string[]) {
  return readFileSync(join(process.cwd(), "src", ...segments), "utf8");
}

export function runRequestDecisionTests() {
  assert.equal(pickSlug("youth", new Set()), "youth");
  assert.equal(pickSlug("youth", new Set(["youth"])), "youth-2");
  assert.equal(pickSlug("youth", new Set(["youth", "youth-2", "youth-3"])), "youth-4");
  assert.equal(pickSlug("youth", new Set(["youth-2"])), "youth");
  const long = "a".repeat(64);
  const picked = pickSlug(long, new Set([long]));
  assert.ok(picked.length <= 64 && picked.endsWith("-2") && !picked.includes("--"));

  // Only the two decision routes of a request are reachable without a workspace in the URL.
  assert.equal(isGlobalApiPathForProxy("/api/admin/workspace-requests/abc-123/approve"), true);
  assert.equal(isGlobalApiPathForProxy("/api/admin/workspace-requests/abc-123/reject"), true);
  assert.equal(isGlobalApiPathForProxy("/api/admin/workspace-requests/abc-123/delete"), false);
  assert.equal(isGlobalApiPathForProxy("/api/admin/workspace-requests/a/b/approve"), false);

  const approve = source("app", "api", "admin", "workspace-requests", "[id]", "approve", "route.ts");
  const reject = source("app", "api", "admin", "workspace-requests", "[id]", "reject", "route.ts");
  for (const route of [approve, reject]) {
    assert.match(route, /requirePlatformAdmin\(\)/);
    assert.match(route, /export async function POST/);
    assert.doesNotMatch(route, /export async function (GET|PUT|PATCH|DELETE)/);
  }

  const decisions = source("features", "mayap", "admin", "request-decisions.ts");
  // A request is claimed while it is still pending, so two admins (or two clicks) cannot decide it twice.
  assert.equal((decisions.match(/updateMany\(\{ where: \{ id, status: "PENDING" \}/g) ?? []).length, 2);
  assert.match(decisions, /decidedById: adminId/);
  // Approving creates the workspace, its owner and the default teams in one transaction.
  assert.match(decisions, /\$transaction\(/);
  assert.match(decisions, /workspace\.create\(/);
  assert.match(decisions, /role: "OWNER"/);
  assert.match(decisions, /userId: request\.requesterId/);
  assert.match(decisions, /seedMinistries\(tx, workspace\.id\)/);
  // Rejecting creates nothing.
  const rejectBody = decisions.slice(decisions.indexOf("export async function rejectRequest"));
  assert.doesNotMatch(rejectBody, /workspace\.create|workspaceMembership\.create/);

  // The old create route (any signed-in user could make a workspace) is gone.
  assert.equal(existsSync(join(process.cwd(), "src", "app", "api", "workspaces", "route.ts")), false);
}
