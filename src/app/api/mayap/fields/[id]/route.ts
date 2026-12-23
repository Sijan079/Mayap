import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireFieldManager, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { updateField } from "@/features/mayap/people/person-field-queries";
import { parseFieldChange } from "@/features/mayap/people/person-fields";

type RouteProps = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteProps) {
  try {
    requireSameOrigin(request);
    const context = await requireFieldManager(workspaceSlugFromRequest(request));
    const { id } = await params;
    const parsed = parseFieldChange(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await updateField(context, id, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result.field);
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/fields/[id]", method: "PATCH", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not save the field." : (error as Error).message }, { status });
  }
}
