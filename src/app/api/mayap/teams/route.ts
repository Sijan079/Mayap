import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireSameOrigin } from "@/lib/platform-admin";
import { loadPeoplePermissions, requireMayapPeopleAction, requireMayapPeopleView, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { listTeams } from "@/features/mayap/people/people-queries";
import { createTeam, listLeaderChoices } from "@/features/mayap/people/team-queries";
import { parseNewTeam } from "@/features/mayap/people/team-input";

// ?archived=1 and ?leaders=1 are for people who can change teams.
export async function GET(request: Request) {
  try {
    const context = await requireMayapPeopleView(workspaceSlugFromRequest(request));
    const search = new URL(request.url).searchParams;
    const archived = search.get("archived") === "1";
    const leaders = search.get("leaders") === "1";
    if ((archived || leaders) && !(await loadPeoplePermissions(context)).canEdit) throw new WorkspaceAuthorizationError(403, "You do not have permission to change teams.");
    if (leaders) return NextResponse.json({ people: await listLeaderChoices(context) });
    return NextResponse.json(await listTeams(context, archived));
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/teams", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Failed to load teams." : (error as Error).message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const context = await requireMayapPeopleAction(workspaceSlugFromRequest(request), "EDIT");
    const parsed = parseNewTeam(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await createTeam(context, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/teams", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not add the team." : (error as Error).message }, { status });
  }
}
