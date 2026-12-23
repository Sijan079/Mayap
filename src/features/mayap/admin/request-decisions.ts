import prisma from "@/lib/prisma";
import { seedMinistries } from "@/lib/settings-server";
import { createWorkspaceSlug } from "@/lib/workspace-slug";
import { pickSlug } from "./request-decision";

export type DecisionResult = { ok: true; workspaceSlug?: string } | { ok: false; reason: "not-pending" };

export async function approveRequest(id: string, adminId: string): Promise<DecisionResult> {
  return prisma.$transaction(async (tx) => {
    // Claim it while it is still pending: a second click or a second admin gets "not-pending".
    const claimed = await tx.workspaceRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "APPROVED", decidedById: adminId, decidedAt: new Date() } });
    if (claimed.count === 0) return { ok: false as const, reason: "not-pending" as const };
    const request = await tx.workspaceRequest.findUniqueOrThrow({ where: { id }, select: { requesterId: true, workspaceName: true } });
    const base = createWorkspaceSlug(request.workspaceName);
    const taken = new Set((await tx.workspace.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((row) => row.slug));
    const workspace = await tx.workspace.create({
      data: { name: request.workspaceName, slug: pickSlug(base, taken) },
      select: { id: true, slug: true },
    });
    await tx.workspaceMembership.create({ data: { workspaceId: workspace.id, userId: request.requesterId, role: "OWNER", status: "ACTIVE" } });
    await seedMinistries(tx, workspace.id);
    await tx.workspaceRequest.update({ where: { id }, data: { workspaceId: workspace.id } });
    return { ok: true as const, workspaceSlug: workspace.slug };
  });
}

export async function rejectRequest(id: string, adminId: string): Promise<DecisionResult> {
  const claimed = await prisma.workspaceRequest.updateMany({ where: { id, status: "PENDING" }, data: { status: "REJECTED", decidedById: adminId, decidedAt: new Date() } });
  return claimed.count === 0 ? { ok: false, reason: "not-pending" } : { ok: true };
}
