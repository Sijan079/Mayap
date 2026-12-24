import type { WorkspaceRole } from "@/lib/workspace-auth";

// Who is in the workspace, as Settings shows it. No database here.

export type MemberRecord = { userId: string; name: string; email: string; role: WorkspaceRole; suspended: boolean };
type MemberSource = { userId: string; role: WorkspaceRole; status: "ACTIVE" | "SUSPENDED"; user: { displayName: string | null; email: string } };

const RANK: Record<WorkspaceRole, number> = { OWNER: 0, ADMIN: 1, MEMBER: 2 };

export const memberName = (user: { displayName: string | null; email: string }) => user.displayName?.trim() || user.email.split("@")[0];

// Owners and Admins see everyone with their email. A Member sees who is here now, and only their own email.
export function memberRows(members: readonly MemberSource[], viewer: { userId: string; role: WorkspaceRole }): MemberRecord[] {
  const manager = viewer.role !== "MEMBER";
  return members
    .filter((member) => manager || member.status === "ACTIVE")
    .map(({ userId, role, status, user }) => ({ userId, name: memberName(user), email: manager || userId === viewer.userId ? user.email : "", role, suspended: status === "SUSPENDED" }))
    .sort((a, b) => RANK[a.role] - RANK[b.role] || a.name.localeCompare(b.name));
}
