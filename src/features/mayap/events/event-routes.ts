import { NextResponse } from "next/server";
import type { z } from "zod";
import { workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { reportRouteFailure } from "@/lib/observability";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requireWorkspaceContext, WorkspaceAuthorizationError } from "@/lib/security-context";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import type { Written } from "./event-types";

function fail(error: unknown, request: Request) {
  const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
  if (status === 500) reportRouteFailure(error, { route: "/api/mayap/events", method: request.method, status, request });
  return NextResponse.json({ error: status === 500 ? "Something went wrong." : (error as Error).message }, { status });
}

// Membership is checked here; which events the member may see or change is checked by the query.
export async function readRoute(request: Request, read: (context: WorkspaceContext) => Promise<object | null>) {
  try {
    const body = await read(await requireWorkspaceContext(workspaceSlugFromRequest(request)));
    return body ? NextResponse.json(body) : NextResponse.json({ error: "Not found." }, { status: 404 });
  } catch (error: unknown) {
    return fail(error, request);
  }
}

export async function writeRoute<T>(request: Request, schema: z.ZodType<T> | null, write: (context: WorkspaceContext, data: T) => Promise<Written>) {
  try {
    requireSameOrigin(request);
    const context = await requireWorkspaceContext(workspaceSlugFromRequest(request));
    let data = undefined as T;
    if (schema) {
      const parsed = schema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form." }, { status: 400 });
      data = parsed.data;
    }
    const result = await write(context, data);
    return result.ok ? NextResponse.json(result) : NextResponse.json({ error: result.error }, { status: result.status });
  } catch (error: unknown) {
    return fail(error, request);
  }
}
