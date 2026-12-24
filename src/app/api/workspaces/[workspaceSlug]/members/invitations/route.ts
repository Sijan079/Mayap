import { NextResponse } from "next/server";
import { createInvite, listInvites, writeInviteEmail } from "@/features/mayap/members/invite-queries";
import { parseInvite } from "@/features/mayap/members/invite-rules";
import { shareableOrigin } from "@/features/sermon-captions/caption-environment";
import { sendMail } from "@/lib/mail";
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

// Saves the invite, then emails it. The invite stays when the email fails, because its link can be sent by hand.
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const context = await requireExplicitWorkspaceRole("ADMIN");
    const parsed = parseInvite(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await createInvite(context, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    let emailed = false;
    try {
      const origin = shareableOrigin({ appUrl: process.env.APP_URL, requestOrigin: new URL(request.url).origin, production: process.env.NODE_ENV === "production" });
      if (origin) emailed = await sendMail({ to: parsed.data.email, ...(await writeInviteEmail(context, result.id, origin)) });
    } catch (error: unknown) {
      reportRouteFailure(error, { route: "/api/workspaces/[workspaceSlug]/members/invitations", method: "POST", status: 502, request });
    }
    return NextResponse.json({ id: result.id, emailed }, { status: 201 });
  } catch (error: unknown) {
    return errorResponse(error, request, "POST", "Failed to create the invite.");
  }
}
