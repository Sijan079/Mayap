import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { requireSameOrigin } from "@/lib/platform-admin";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireMayapPeopleAction, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { setPersonArchived } from "@/features/mayap/people/people-queries";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    requireSameOrigin(request);
    const context = await requireMayapPeopleAction(workspaceSlugFromRequest(request), "EDIT");
    const { id } = await params;
    const result = await setPersonArchived(context, id, false);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ id });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people/[id]/restore", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not save the change." : (error as Error).message }, { status });
  }
}
