import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireFieldManager, requireMayapPeopleView, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { createField, isFieldManager, listFields } from "@/features/mayap/people/person-field-queries";
import { parseNewField } from "@/features/mayap/people/person-fields";

export async function GET(request: Request) {
  try {
    const context = await requireMayapPeopleView(workspaceSlugFromRequest(request));
    const canManage = isFieldManager(context);
    const archived = canManage && new URL(request.url).searchParams.get("archived") === "1";
    return NextResponse.json({ fields: await listFields(context, archived), canManage });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/fields", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Failed to load fields." : (error as Error).message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const context = await requireFieldManager(workspaceSlugFromRequest(request));
    const parsed = parseNewField(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const result = await createField(context, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result.field, { status: 201 });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/fields", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not add the field." : (error as Error).message }, { status });
  }
}
