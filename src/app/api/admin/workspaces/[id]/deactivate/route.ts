import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { requirePlatformAdmin, requireSameOrigin } from "@/lib/platform-admin";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { setWorkspaceActive } from "@/features/mayap/admin/workspace-queries";

// Platform admins only.
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    requireSameOrigin(request);
    await requirePlatformAdmin();
    const { id } = await context.params;
    const result = await setWorkspaceActive(id, false);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/admin/workspaces/[id]/deactivate", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not save the change." : (error as Error).message }, { status });
  }
}
