import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { requirePlatformAdmin, requireSameOrigin } from "@/lib/platform-admin";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { approveRequest } from "@/features/mayap/admin/request-decisions";

// Platform admins only. Not tied to a workspace.
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    requireSameOrigin(request);
    const admin = await requirePlatformAdmin();
    const { id } = await context.params;
    const result = await approveRequest(id, admin.id);
    if (!result.ok) return NextResponse.json({ error: "This request was already decided." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/admin/workspace-requests/[id]/approve", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not save the decision." : (error as Error).message }, { status });
  }
}
