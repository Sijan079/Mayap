import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { listAdminWorkspaces } from "@/features/mayap/admin/workspace-queries";

// Platform admins only. Lists every workspace.
export async function GET(request: Request) {
  try {
    await requirePlatformAdmin();
    return NextResponse.json({ items: await listAdminWorkspaces() });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/admin/workspaces", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not load workspaces." : (error as Error).message }, { status });
  }
}
