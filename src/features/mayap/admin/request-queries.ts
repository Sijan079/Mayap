import prisma from "@/lib/prisma";
import { requestDate, type RequestStatus } from "./admin-view";
import type { AdminRequestsResult } from "./request-types";

const MAX_ROWS = 200;

export async function listWorkspaceRequests(status: RequestStatus): Promise<AdminRequestsResult> {
  const [rows, pending, approved, rejected] = await Promise.all([
    prisma.workspaceRequest.findMany({
      where: { status },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: MAX_ROWS,
      select: {
        id: true,
        workspaceName: true,
        churchName: true,
        purpose: true,
        createdAt: true,
        requester: { select: { email: true, displayName: true } },
      },
    }),
    prisma.workspaceRequest.count({ where: { status: "PENDING" } }),
    prisma.workspaceRequest.count({ where: { status: "APPROVED" } }),
    prisma.workspaceRequest.count({ where: { status: "REJECTED" } }),
  ]);
  return {
    status,
    items: rows.map((row) => ({
      id: row.id,
      workspaceName: row.workspaceName,
      churchName: row.churchName,
      purpose: row.purpose,
      requestedBy: row.requester.email,
      date: requestDate(row.createdAt),
    })),
    counts: { pending, approved, rejected },
  };
}
