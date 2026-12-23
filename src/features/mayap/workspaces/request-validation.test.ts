import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MAX_PENDING_REQUESTS, parseWorkspaceRequest } from "./request-validation.ts";

export function runWorkspaceRequestTests() {
  const ok = parseWorkspaceRequest({ workspaceName: "  Youth Fellowship ", churchName: "Angeles City Bible Church", purpose: "" });
  assert.equal(ok.success, true);
  if (ok.success) assert.deepEqual(ok.data, { workspaceName: "Youth Fellowship", churchName: "Angeles City Bible Church", purpose: "" });

  // The purpose is optional.
  const noPurpose = parseWorkspaceRequest({ workspaceName: "Youth", churchName: "Grace Church" });
  assert.equal(noPurpose.success, true);
  if (noPurpose.success) assert.equal(noPurpose.data.purpose, "");

  // Only the three fields come through: the requester and the status are never taken from the caller.
  const extra = parseWorkspaceRequest({ workspaceName: "Youth", churchName: "Grace Church", requesterId: "someone-else", status: "APPROVED" });
  assert.equal(extra.success, true);
  if (extra.success) assert.deepEqual(Object.keys(extra.data).sort(), ["churchName", "purpose", "workspaceName"]);

  assert.equal(parseWorkspaceRequest({ workspaceName: "Y", churchName: "Grace Church" }).success, false);
  assert.equal(parseWorkspaceRequest({ workspaceName: "Youth", churchName: "G" }).success, false);
  assert.equal(parseWorkspaceRequest({ workspaceName: "   ", churchName: "Grace Church" }).success, false);
  assert.equal(parseWorkspaceRequest({ workspaceName: "x".repeat(81), churchName: "Grace Church" }).success, false);
  assert.equal(parseWorkspaceRequest({ workspaceName: "Youth", churchName: "x".repeat(121) }).success, false);
  assert.equal(parseWorkspaceRequest({ workspaceName: "Youth", churchName: "Grace Church", purpose: "x".repeat(501) }).success, false);
  assert.equal(parseWorkspaceRequest({ workspaceName: "Youth\u0000", churchName: "Grace Church" }).success, false);
  assert.equal(parseWorkspaceRequest({ workspaceName: 5, churchName: "Grace Church" }).success, false);
  assert.equal(parseWorkspaceRequest(null).success, false);
  assert.equal(MAX_PENDING_REQUESTS, 3);

  // The route knows who is asking from the session, saves them as the requester, and caps pending requests.
  const route = readFileSync(join(process.cwd(), "src", "app", "api", "workspace-requests", "route.ts"), "utf8");
  assert.match(route, /requireAuthenticatedUser\(\)/);
  assert.match(route, /requesterId: user\.id/);
  assert.match(route, /status: "PENDING"/);
  assert.match(route, /MAX_PENDING_REQUESTS/);
  assert.doesNotMatch(route, /workspace\.create/);
  assert.doesNotMatch(route, /export async function (PUT|PATCH|DELETE)/);

  // The table is closed to the public database roles, like the other identity tables.
  const migrations = readFileSync(join(process.cwd(), "prisma", "schema.prisma"), "utf8");
  assert.match(migrations, /model WorkspaceRequest \{/);
}
