import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { memberRows } from "./member-view";

export async function listMembers(context: WorkspaceContext) {
  const members = await prisma.workspaceMembership.findMany({
    where: { workspaceId: context.workspaceId },
    select: { role: true, status: true, user: { select: { id: true, displayName: true, email: true } } },
  });
  return memberRows(members, context);
}
