import prisma from "@/lib/prisma";
import { canDelete, nameMatches } from "./workspace-admin";
import type { AdminWorkspaceRow } from "./workspace-types";

export async function listAdminWorkspaces(): Promise<AdminWorkspaceRow[]> {
  const rows = await prisma.workspace.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: 500,
    select: {
      id: true,
      name: true,
      slug: true,
      deactivatedAt: true,
      _count: { select: { memberships: { where: { status: "ACTIVE" } } } },
      memberships: { where: { role: "OWNER", status: "ACTIVE" }, orderBy: { createdAt: "asc" }, take: 1, select: { user: { select: { email: true } } } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    owner: row.memberships[0]?.user.email ?? "",
    members: row._count.memberships,
    active: row.deactivatedAt === null,
  }));
}

export type WorkspaceActionResult = { ok: true } | { ok: false; status: 400 | 404 | 409; error: string };

export async function setWorkspaceActive(id: string, active: boolean): Promise<WorkspaceActionResult> {
  const changed = await prisma.workspace.updateMany({
    where: active ? { id } : { id, deactivatedAt: null },
    data: { deactivatedAt: active ? null : new Date() },
  });
  if (changed.count === 0 && !(await prisma.workspace.findUnique({ where: { id }, select: { id: true } }))) {
    return { ok: false, status: 404, error: "Workspace not found." };
  }
  return { ok: true };
}

export async function deleteWorkspace(id: string, typedName: string | undefined): Promise<WorkspaceActionResult> {
  const workspace = await prisma.workspace.findUnique({ where: { id }, select: { name: true, deactivatedAt: true } });
  if (!workspace) return { ok: false, status: 404, error: "Workspace not found." };
  if (!canDelete(workspace.deactivatedAt)) return { ok: false, status: 409, error: "Turn the workspace off before deleting it." };
  if (!nameMatches(workspace.name, typedName)) return { ok: false, status: 400, error: "The name does not match." };
  // Checked again inside the delete, so a workspace turned back on in between is never removed.
  const removed = await prisma.workspace.deleteMany({ where: { id, name: workspace.name, deactivatedAt: { not: null } } });
  return removed.count === 0 ? { ok: false, status: 409, error: "Turn the workspace off before deleting it." } : { ok: true };
}
