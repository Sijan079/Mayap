import type { Prisma, WorkspaceRole } from "@prisma/client";
import { z } from "zod";
import { canManageMember } from "../../../lib/workspace-auth.ts";

// Inviting someone: who may, and what happens when the invite is used. The invite is tied to an email and used after signing in.

export const INVITE_DAYS = 30;
// Each invite is an email to someone outside the app, so one person can send only so many.
export const INVITES_PER_DAY = 50;
export type InviteRecord = { id: string; email: string; role: WorkspaceRole; expired: boolean };
export type InviteInput = { email: string; role: "ADMIN" | "MEMBER" };

const inviteInput = z.object({ email: z.string().trim().toLowerCase().max(254).email(), role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER") });

export function parseInvite(value: unknown): { ok: true; data: InviteInput } | { ok: false; error: string } {
  const parsed = inviteInput.safeParse(value);
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, error: parsed.error.issues[0]?.path[0] === "role" ? "Choose Member or Admin." : "Enter a full email address." };
}

// Same rule as changing a member: only an Owner makes or removes Admins.
export const mayInvite = (actor: WorkspaceRole, role: WorkspaceRole) => canManageMember(actor, role);

type Accepted = { ok: true; slug: string } | { ok: false; status: number; error: string };

export async function acceptInvite(tx: Prisma.TransactionClient, { inviteId, user, now }: { inviteId: string; user: { id: string; email: string }; now: Date }): Promise<Accepted> {
  // One update both checks and uses the invite, so two taps cannot use it twice.
  const used = await tx.workspaceInvitation.updateMany({
    where: { id: inviteId, email: user.email, status: "PENDING", expiresAt: { gt: now }, workspace: { deactivatedAt: null } },
    data: { status: "ACCEPTED", acceptedAt: now },
  });
  if (used.count !== 1) return { ok: false, status: 409, error: "This invite no longer works. Ask for a new one." };
  const invite = await tx.workspaceInvitation.findUniqueOrThrow({ where: { id: inviteId }, select: { workspaceId: true, role: true, workspace: { select: { slug: true } } } });
  // Someone already in the workspace keeps the role and status they have.
  await tx.workspaceMembership.createMany({ data: [{ workspaceId: invite.workspaceId, userId: user.id, role: invite.role, status: "ACTIVE" }], skipDuplicates: true });
  const membership = await tx.workspaceMembership.findUniqueOrThrow({ where: { workspaceId_userId: { workspaceId: invite.workspaceId, userId: user.id } }, select: { status: true } });
  if (membership.status !== "ACTIVE") return { ok: false, status: 403, error: "Your access to this workspace is suspended. Ask its Owner." };
  return { ok: true, slug: invite.workspace.slug };
}
