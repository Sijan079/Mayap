import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isGlobalApiPathForProxy } from "../../../lib/proxy-paths.ts";
import { canDelete, nameMatches } from "./workspace-admin.ts";

function source(...segments: string[]) {
  return readFileSync(join(process.cwd(), ...segments), "utf8");
}

export function runWorkspaceAdminTests() {
  // Delete is only for a deactivated workspace, and only when the typed name is exactly its name.
  assert.equal(canDelete(null), false);
  assert.equal(canDelete(new Date()), true);
  assert.equal(nameMatches("Youth", "Youth"), true);
  assert.equal(nameMatches("Youth", " Youth "), false);
  assert.equal(nameMatches("Youth", "youth"), false);
  assert.equal(nameMatches("Youth", ""), false);
  assert.equal(nameMatches("Youth", undefined), false);

  for (const path of ["/api/admin/workspaces", "/api/admin/workspaces/abc", "/api/admin/workspaces/abc/deactivate", "/api/admin/workspaces/abc/activate"]) {
    assert.equal(isGlobalApiPathForProxy(path), true, path);
  }
  for (const path of ["/api/admin/workspaces/abc/delete", "/api/admin/workspaces/a/b", "/api/admin/workspaces/abc/activate/x"]) {
    assert.equal(isGlobalApiPathForProxy(path), false, path);
  }

  assert.match(source("prisma", "schema.prisma"), /deactivatedAt\s+DateTime\?/);

  // A deactivated workspace is refused for every member by the one guard all workspace routes and pages use.
  const guard = source("src", "lib", "security-context.ts");
  assert.match(guard, /workspace\.deactivatedAt/);

  const base = ["src", "app", "api", "admin", "workspaces"];
  const list = source(...base, "route.ts");
  const one = source(...base, "[id]", "route.ts");
  const deactivate = source(...base, "[id]", "deactivate", "route.ts");
  const activate = source(...base, "[id]", "activate", "route.ts");
  for (const route of [list, one, deactivate, activate]) assert.match(route, /requirePlatformAdmin\(\)/);
  assert.match(list, /export async function GET/);
  assert.doesNotMatch(list, /export async function (POST|PUT|PATCH|DELETE)/);
  assert.match(deactivate, /export async function POST/);
  assert.match(activate, /export async function POST/);
  assert.match(one, /export async function DELETE/);
  assert.doesNotMatch(one, /export async function (GET|POST|PUT|PATCH)/);

  // Delete is guarded twice: checked first for a clear message, then again inside the delete itself.
  const queries = source("src", "features", "mayap", "admin", "workspace-queries.ts");
  assert.match(queries, /canDelete\(/);
  assert.match(queries, /nameMatches\(/);
  assert.match(queries, /deleteMany\(\{ where: \{ id, name: workspace\.name, deactivatedAt: \{ not: null \} \} \}\)/);

  assert.equal(existsSync(join(process.cwd(), "src", "app", "api", "admin", "workspaces", "[id]", "delete")), false);
}
