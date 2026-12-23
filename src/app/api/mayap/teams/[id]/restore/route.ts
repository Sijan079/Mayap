import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireMayapPeopleAction, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { setTeamArchived } from "@/features/mayap/people/team-queries";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  try {
    requireSameOrigin(request);
    const context = await requireMayapPeopleAction(workspaceSlugFromRequest(request), "EDIT");
    const result = await setTeamArchived(context, (await params).id, false);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/teams/[id]/restore", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not save the team." : (error as Error).message }, { status });
  }
}
