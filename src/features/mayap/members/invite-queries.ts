import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { inviteEmail } from "./invite-email";
import { memberName } from "./member-view";
import { INVITE_DAYS, INVITES_PER_DAY, mayInvite, type InviteInput, type InviteRecord } from "./invite-rules";

type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string };

export async function listInvites(context: WorkspaceContext): Promise<InviteRecord[]> {
  if (context.role === "MEMBER") return [];
  const rows = await prisma.workspaceInvitation.findMany({
    where: { workspaceId: context.workspaceId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: { id: true, email: true, role: true, expiresAt: true },
  });
  const now = new Date();
  return rows.map(({ expiresAt, ...row }) => ({ ...row, expired: expiresAt <= now }));
}

export async function createInvite(context: WorkspaceContext, { email, role }: InviteInput): Promise<Result<{ id: string }>> {
  if (!mayInvite(context.role, role)) return { ok: false, status: 403, error: "Only an Owner can invite an Admin." };
  if (await prisma.workspaceMembership.count({ where: { workspaceId: context.workspaceId, user: { email } } })) return { ok: false, status: 409, error: "This person is already in the workspace." };
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if ((await prisma.workspaceInvitation.count({ where: { invitedByUserId: context.userId, createdAt: { gt: dayAgo } } })) >= INVITES_PER_DAY) return { ok: false, status: 429, error: `You can send ${INVITES_PER_DAY} invites a day. Try again tomorrow.` };
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000);
  const waiting = await prisma.workspaceInvitation.findFirst({ where: { workspaceId: context.workspaceId, email, status: "PENDING" }, select: { id: true, role: true, expiresAt: true } });
  if (waiting && waiting.expiresAt > new Date()) return { ok: false, status: 409, error: "This email already has an invite. Its link is in the Members list." };
  // An old invite is started again, not left in the way.
  if (waiting) await prisma.workspaceInvitation.update({ where: { id: waiting.id }, data: { role, expiresAt, invitedByUserId: context.userId } });
  const { id } = waiting ?? (await prisma.workspaceInvitation.create({ data: { workspaceId: context.workspaceId, email, role, invitedByUserId: context.userId, expiresAt }, select: { id: true } }));
  return { ok: true, id };
}

export async function writeInviteEmail(context: WorkspaceContext, id: string, origin: string) {
  const [workspace, inviter] = await Promise.all([
    prisma.workspace.findUniqueOrThrow({ where: { id: context.workspaceId }, select: { name: true } }),
    prisma.user.findUniqueOrThrow({ where: { id: context.userId }, select: { displayName: true, email: true } }),
  ]);
  return inviteEmail({ inviter: memberName(inviter), workspace: workspace.name, link: `${origin}/workspaces?invite=${id}` });
}

export async function removeInvite(context: WorkspaceContext, id: string): Promise<Result<object>> {
  const invite = await prisma.workspaceInvitation.findFirst({ where: { id, workspaceId: context.workspaceId, status: "PENDING" }, select: { role: true } });
  if (!invite) return { ok: false, status: 404, error: "This invite was already used or removed." };
  if (!mayInvite(context.role, invite.role)) return { ok: false, status: 403, error: "Only an Owner can remove an Admin's invite." };
  await prisma.workspaceInvitation.updateMany({ where: { id, workspaceId: context.workspaceId, status: "PENDING" }, data: { status: "REVOKED" } });
  return { ok: true };
}

// What the signed-in person can join, by their own email only.
export async function invitesFor(user: { id: string; email: string }) {
  const rows = await prisma.workspaceInvitation.findMany({
    where: { email: user.email, status: "PENDING", expiresAt: { gt: new Date() }, workspace: { deactivatedAt: null, memberships: { none: { userId: user.id } } } },
    orderBy: { createdAt: "desc" },
    select: { id: true, role: true, workspace: { select: { name: true } } },
  });
  return rows.map(({ id, role, workspace }) => ({ id, role, workspace: workspace.name }));
}

// Opening an invite link again after joining goes to the workspace.
export async function joinedThrough(user: { id: string; email: string }, inviteId: string) {
  const row = await prisma.workspaceInvitation.findFirst({
    where: { id: inviteId, email: user.email, workspace: { deactivatedAt: null, memberships: { some: { userId: user.id, status: "ACTIVE" } } } },
    select: { workspace: { select: { slug: true } } },
  });
  return row?.workspace.slug ?? null;
}
