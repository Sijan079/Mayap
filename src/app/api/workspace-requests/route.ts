import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { reportRouteFailure } from "@/lib/observability";
import { requireAuthenticatedUser, WorkspaceAuthorizationError } from "@/lib/security-context";
import { MAX_PENDING_REQUESTS, parseWorkspaceRequest } from "@/features/mayap/workspaces/request-validation";

// Not workspace-scoped: a person asks for a workspace before they have one. Saving a request creates nothing else.
export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const body = await request.json().catch(() => null);
    const parsed = parseWorkspaceRequest(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form." }, { status: 400 });
    }

    // The same request sent again, after a lost answer, is still one request.
    const same = await prisma.workspaceRequest.findFirst({ where: { requesterId: user.id, status: "PENDING", workspaceName: parsed.data.workspaceName, churchName: parsed.data.churchName }, select: { id: true, workspaceName: true, status: true } });
    if (same) return NextResponse.json(same);

    const pending = await prisma.workspaceRequest.count({ where: { requesterId: user.id, status: "PENDING" } });
    if (pending >= MAX_PENDING_REQUESTS) {
      return NextResponse.json({ error: "You already have requests waiting for approval." }, { status: 429 });
    }

    const created = await prisma.workspaceRequest.create({
      data: { requesterId: user.id, status: "PENDING", ...parsed.data },
      select: { id: true, workspaceName: true, status: true },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/workspace-requests", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not send the request." : (error as Error).message }, { status });
  }
}
