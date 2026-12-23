import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { requirePlatformAdmin, requireSameOrigin } from "@/lib/platform-admin";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { deleteWorkspace } from "@/features/mayap/admin/workspace-queries";

// Platform admins only. Permanent: only a turned-off workspace, and only with its exact name typed.
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    requireSameOrigin(request);
    await requirePlatformAdmin();
    const { id } = await context.params;
    const body = (await request.json().catch(() => null)) as { confirmName?: unknown } | null;
    const typed = typeof body?.confirmName === "string" ? body.confirmName : undefined;
    const result = await deleteWorkspace(id, typed);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/admin/workspaces/[id]", method: "DELETE", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not delete the workspace." : (error as Error).message }, { status });
  }
}
