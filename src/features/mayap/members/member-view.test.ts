import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { memberRows } from "./member-view.ts";

export function runMayapMemberTests() {
  const rows = [
    { userId: "u1", role: "MEMBER", status: "ACTIVE", user: { displayName: "Zed", email: "zed@example.com" } },
    { userId: "u2", role: "MEMBER", status: "ACTIVE", user: { displayName: " ", email: "ana.b@example.com" } },
    { userId: "u3", role: "ADMIN", status: "SUSPENDED", user: { displayName: "Ben", email: "ben@example.com" } },
    { userId: "u4", role: "OWNER", status: "ACTIVE", user: { displayName: "Mia", email: "mia@example.com" } },
  ] as const;

  // Owner, then Admins, then Members, each by name. Without a name, the start of the email stands in.
  const owner = memberRows(rows, { userId: "u4", role: "OWNER" });
  assert.deepEqual(owner.map((row) => row.name), ["Mia", "Ben", "ana.b", "Zed"]);
  assert.deepEqual(owner.map((row) => row.email), ["mia@example.com", "ben@example.com", "ana.b@example.com", "zed@example.com"]);
  assert.deepEqual(owner.map((row) => row.suspended), [false, true, false, false]);
  assert.equal(memberRows(rows, { userId: "u3", role: "ADMIN" }).length, 4);

  // A Member sees who is here now, and only their own email.
  const member = memberRows(rows, { userId: "u1", role: "MEMBER" });
  assert.deepEqual(member.map((row) => [row.name, row.email]), [["Mia", ""], ["ana.b", ""], ["Zed", "zed@example.com"]]);
  assert.doesNotMatch(JSON.stringify(member), /mia@|ana\.b@|ben/i);

  // Only this workspace's members, and nothing made up on the screen.
  assert.match(readFileSync("src/features/mayap/members/member-queries.ts", "utf8"), /where: \{ workspaceId: context\.workspaceId \}/);
  const settings = readFileSync("src/features/mayap/app/settings-screen.tsx", "utf8");
  assert.doesNotMatch(settings, /sample/i);
}
