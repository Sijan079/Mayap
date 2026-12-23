import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireMayapPeopleView, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { listPeople } from "@/features/mayap/people/people-queries";
import { parseListParams } from "@/features/mayap/people/people-view";

export async function GET(request: Request) {
  try {
    const context = await requireMayapPeopleView(workspaceSlugFromRequest(request));
    return NextResponse.json(await listPeople(context, parseListParams(new URL(request.url).searchParams)));
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Failed to load people." : (error as Error).message }, { status });
  }
}
