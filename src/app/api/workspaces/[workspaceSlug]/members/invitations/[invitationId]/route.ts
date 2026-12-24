import { NextResponse } from "next/server";
import { removeInvite } from "@/features/mayap/members/invite-queries";
import { reportRouteFailure } from "@/lib/observability";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireExplicitWorkspaceRole, WorkspaceAuthorizationError } from "@/lib/security-context";

type RouteParams = { params: Promise<{ invitationId: string }> };

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    requireSameOrigin(request);
    const context = await requireExplicitWorkspaceRole("ADMIN");
    const result = await removeInvite(context, (await params).invitationId);
    return result.ok ? NextResponse.json({ success: true }) : NextResponse.json({ error: result.error }, { status: result.status });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/workspaces/[workspaceSlug]/members/invitations/[invitationId]", method: "DELETE", status, request });
    return NextResponse.json({ error: status === 500 ? "Failed to remove the invite." : (error as Error).message }, { status });
  }
}
