import { NextResponse } from "next/server";
import { acceptInvite } from "@/features/mayap/members/invite-rules";
import { reportRouteFailure } from "@/lib/observability";
import { requireSameOrigin } from "@/lib/platform-admin";
import prisma from "@/lib/prisma";
import { requireAuthenticatedUser, WorkspaceAuthorizationError } from "@/lib/security-context";

type RouteParams = { params: Promise<{ invitationId: string }> };

// Not workspace-scoped: the person is not in the workspace yet. The invite must be for the email they signed in with.
export async function POST(request: Request, { params }: RouteParams) {
  try {
    requireSameOrigin(request);
    const user = await requireAuthenticatedUser();
    const { invitationId } = await params;
    const result = await prisma.$transaction((tx) => acceptInvite(tx, { inviteId: invitationId, user, now: new Date() }));
    return result.ok ? NextResponse.json({ slug: result.slug }) : NextResponse.json({ error: result.error }, { status: result.status });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/invitations/[invitationId]/accept", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not join the workspace." : (error as Error).message }, { status });
  }
}
