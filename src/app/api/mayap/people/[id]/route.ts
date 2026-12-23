import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireMayapPeopleAction, requireMayapPeopleView, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { getPerson, updatePerson } from "@/features/mayap/people/people-queries";
import { parsePersonInput } from "@/features/mayap/people/person-input";
import { requireSameOrigin } from "@/lib/platform-admin";

type RouteProps = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteProps) {
  try {
    const { id } = await params;
    const context = await requireMayapPeopleView(workspaceSlugFromRequest(request));
    const person = await getPerson(context, id);
    if (!person) return NextResponse.json({ error: "Person not found." }, { status: 404 });
    return NextResponse.json(person);
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people/[id]", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Failed to load the person." : (error as Error).message }, { status });
  }
}

export async function PATCH(request: Request, { params }: RouteProps) {
  try {
    requireSameOrigin(request);
    const context = await requireMayapPeopleAction(workspaceSlugFromRequest(request), "EDIT");
    const { id } = await params;
    const parsed = parsePersonInput(await request.json().catch(() => null), "update");
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await updatePerson(context, id, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ id });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people/[id]", method: "PATCH", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not save the person." : (error as Error).message }, { status });
  }
}
