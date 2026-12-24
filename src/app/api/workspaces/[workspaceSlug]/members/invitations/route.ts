import { NextResponse } from "next/server";
import { createInvite, listInvites } from "@/features/mayap/members/invite-queries";
import { parseInvite } from "@/features/mayap/members/invite-rules";
import { reportRouteFailure } from "@/lib/observability";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireExplicitWorkspaceRole, WorkspaceAuthorizationError } from "@/lib/security-context";

function errorResponse(error: unknown, request: Request, method: string, fallback: string) {
  const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
  if (status === 500) reportRouteFailure(error, { route: "/api/workspaces/[workspaceSlug]/members/invitations", method, status, request });
  return NextResponse.json({ error: status === 500 ? fallback : (error as Error).message }, { status });
}

export async function GET(request: Request) {
  try {
    return NextResponse.json(await listInvites(await requireExplicitWorkspaceRole("ADMIN")));
  } catch (error: unknown) {
    return errorResponse(error, request, "GET", "Failed to load invites.");
  }
}

// Saves the invite only. Nothing is emailed: the Owner or Admin sends the link.
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const context = await requireExplicitWorkspaceRole("ADMIN");
    const parsed = parseInvite(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await createInvite(context, parsed.data);
    return result.ok ? NextResponse.json({ id: result.id }, { status: 201 }) : NextResponse.json({ error: result.error }, { status: result.status });
  } catch (error: unknown) {
    return errorResponse(error, request, "POST", "Failed to create the invite.");
  }
}
