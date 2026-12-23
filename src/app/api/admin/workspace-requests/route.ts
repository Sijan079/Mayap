import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { parseRequestTab } from "@/features/mayap/admin/admin-view";
import { listWorkspaceRequests } from "@/features/mayap/admin/request-queries";

// Platform admins only. Not tied to a workspace.
export async function GET(request: Request) {
  try {
    await requirePlatformAdmin();
    const status = parseRequestTab(new URL(request.url).searchParams.get("status"));
    return NextResponse.json(await listWorkspaceRequests(status));
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/admin/workspace-requests", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not load requests." : (error as Error).message }, { status });
  }
}
