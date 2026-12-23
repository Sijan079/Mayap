import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { loadPeoplePermissions, requireMayapPeopleAction, requireMayapPeopleView, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { createPerson, listPeople } from "@/features/mayap/people/people-queries";
import { parsePersonInput } from "@/features/mayap/people/person-input";
import { requireSameOrigin } from "@/lib/platform-admin";
import { parseListParams } from "@/features/mayap/people/people-view";

export async function GET(request: Request) {
  try {
    const context = await requireMayapPeopleView(workspaceSlugFromRequest(request));
    const params = parseListParams(new URL(request.url).searchParams);
    const permissions = await loadPeoplePermissions(context);
    // Archived people are seen only by someone who can restore them.
    if (params.archived && !permissions.canEdit) throw new WorkspaceAuthorizationError(403, "You do not have permission to see archived people.");
    return NextResponse.json({ ...(await listPeople(context, params)), ...permissions });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Failed to load people." : (error as Error).message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const context = await requireMayapPeopleAction(workspaceSlugFromRequest(request), "CREATE");
    const parsed = parsePersonInput(await request.json().catch(() => null), "create");
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await createPerson(context, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not add the person." : (error as Error).message }, { status });
  }
}
