import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { memberRows } from "./member-view";

export async function listMembers(context: WorkspaceContext) {
  const members = await prisma.workspaceMembership.findMany({
    where: { workspaceId: context.workspaceId },
    select: { userId: true, role: true, status: true, user: { select: { displayName: true, email: true } } },
  });
  return memberRows(members, context);
}
