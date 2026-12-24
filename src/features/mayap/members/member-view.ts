import type { WorkspaceRole } from "@/lib/workspace-auth";

// Who is in the workspace, as Settings shows it. No database here.

export type MemberRecord = { userId: string; name: string; email: string; role: WorkspaceRole; suspended: boolean };
type MemberSource = { role: WorkspaceRole; status: "ACTIVE" | "SUSPENDED"; user: { id: string; displayName: string | null; email: string } };
type Viewer = { userId: string; role: WorkspaceRole };

const RANK: Record<WorkspaceRole, number> = { OWNER: 0, ADMIN: 1, MEMBER: 2 };

export const memberName = (user: { displayName: string | null; email: string }) => user.displayName?.trim() || user.email.split("@")[0];

// Owners and Admins see everyone with their email. A Member sees who is here now, and only their own email.
export function visibleMembers<T extends MemberSource>(members: readonly T[], viewer: Viewer): T[] {
  if (viewer.role === "OWNER" || viewer.role === "ADMIN") return [...members];
  return members
    .filter((member) => member.status === "ACTIVE")
    .map((member) => (member.user.id === viewer.userId ? member : { ...member, user: { ...member.user, displayName: memberName(member.user), email: "" } }));
}

export function memberRows(members: readonly MemberSource[], viewer: Viewer): MemberRecord[] {
  return visibleMembers(members, viewer)
    .map(({ role, status, user }) => ({ userId: user.id, name: memberName(user), email: user.email, role, suspended: status === "SUSPENDED" }))
    .sort((a, b) => RANK[a.role] - RANK[b.role] || a.name.localeCompare(b.name));
}
