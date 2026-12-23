import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireFieldManager, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { importPeople } from "@/features/mayap/people/people-import-queries";
import { importBody } from "@/features/mayap/people/person-import";

// Adds many people, and maybe new fields, so it is for Owners and Admins.
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const context = await requireFieldManager(workspaceSlugFromRequest(request));
    const parsed = importBody.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "That file is too large or not readable." }, { status: 400 });
    const { dryRun, ...data } = parsed.data;
    const result = await importPeople(context, data, dryRun);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json(result);
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people/import", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not import." : (error as Error).message }, { status });
  }
}
