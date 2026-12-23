import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireMayapPeopleView, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { getPerson } from "@/features/mayap/people/people-queries";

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
