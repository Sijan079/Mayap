import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireMayapPeopleAction, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { addPeopleToTeam } from "@/features/mayap/people/team-queries";
import { parseTeamPeople } from "@/features/mayap/people/team-input";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  try {
    requireSameOrigin(request);
    const context = await requireMayapPeopleAction(workspaceSlugFromRequest(request), "EDIT");
    const parsed = parseTeamPeople(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await addPeopleToTeam(context, (await params).id, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/teams/[id]/people", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not add them to the team." : (error as Error).message }, { status });
  }
}
