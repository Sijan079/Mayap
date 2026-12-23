import { NextResponse } from "next/server";
import { reportRouteFailure } from "@/lib/observability";
import { WorkspaceAuthorizationError } from "@/lib/security-context";
import { requireSameOrigin } from "@/lib/platform-admin";
import { requirePeopleExport, workspaceSlugFromRequest } from "@/features/mayap/people/people-access";
import { exportRows } from "@/features/mayap/people/people-queries";
import { listFields } from "@/features/mayap/people/person-field-queries";
import { exportColumns, parseExportRequest, toCsv, toXlsx } from "@/features/mayap/people/person-export";
import { parseListParams } from "@/features/mayap/people/people-view";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// The columns to tick.
export async function GET(request: Request) {
  try {
    const context = await requirePeopleExport(workspaceSlugFromRequest(request));
    return NextResponse.json({ columns: exportColumns(await listFields(context)) });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people/export", method: "GET", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not load the columns." : (error as Error).message }, { status });
  }
}

// The file. The same list filters as the screen, without paging.
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const context = await requirePeopleExport(workspaceSlugFromRequest(request));
    const parsed = parseExportRequest(await request.json().catch(() => null), exportColumns(await listFields(context)));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const { columns, format } = parsed.data;
    const rows = await exportRows(context, parseListParams(new URL(request.url).searchParams), columns);
    if (!rows) return NextResponse.json({ error: "Too many people for one file. Export one team at a time." }, { status: 400 });
    const file = format === "csv" ? toCsv(rows) : new Uint8Array(await toXlsx(rows));
    return new Response(file, {
      headers: {
        "content-type": format === "csv" ? "text/csv; charset=utf-8" : XLSX_TYPE,
        "content-disposition": `attachment; filename="people-${new Date().toISOString().slice(0, 10)}.${format}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error: unknown) {
    const status = error instanceof WorkspaceAuthorizationError ? error.status : 500;
    if (status === 500) reportRouteFailure(error, { route: "/api/mayap/people/export", method: "POST", status, request });
    return NextResponse.json({ error: status === 500 ? "Could not export." : (error as Error).message }, { status });
  }
}
