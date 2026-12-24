import { hasModuleAction } from "@/lib/event-access";
import { requireWorkspaceContext, WorkspaceAuthorizationError } from "@/lib/security-context";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { canPerformPeopleAction } from "@/features/people/people-access-rules";

export async function canViewPeople(context: WorkspaceContext) {
  const view = await hasModuleAction(context, "PEOPLE", "VIEW");
  return canPerformPeopleAction(context.role, "VIEW", { VIEW: view, CREATE: false, EDIT: false });
}

// Every People and Teams read goes through here: an active member of this workspace with the People view grant.
export async function requireMayapPeopleView(workspaceSlug: string) {
  const context = await requireWorkspaceContext(workspaceSlug);
  if (!(await canViewPeople(context))) {
    throw new WorkspaceAuthorizationError(403, "You do not have permission to use People.");
  }
  return context;
}

// The proxy sets this header from the /api/workspaces/{slug}/ part of the URL and overwrites any value the caller sent.
export function workspaceSlugFromRequest(request: Request) {
  const slug = request.headers.get("x-worship-workspace-slug")?.trim();
  if (!slug) throw new WorkspaceAuthorizationError(400, "Workspace scope is required.");
  return slug;
}

export type PeoplePermissionsView = { canCreate: boolean; canEdit: boolean; canExport: boolean; canImport: boolean };

async function loadGrants(context: WorkspaceContext) {
  const [VIEW, CREATE, EDIT] = await Promise.all([
    hasModuleAction(context, "PEOPLE", "VIEW"),
    hasModuleAction(context, "PEOPLE", "CREATE"),
    hasModuleAction(context, "PEOPLE", "EDIT"),
  ]);
  return { VIEW, CREATE, EDIT };
}

// Changing the directory: the grant for this action, checked inside the route. Edit includes archive and restore.
export async function requireMayapPeopleAction(workspaceSlug: string, action: "CREATE" | "EDIT") {
  const context = await requireWorkspaceContext(workspaceSlug);
  if (!canPerformPeopleAction(context.role, action, await loadGrants(context))) {
    throw new WorkspaceAuthorizationError(403, "You do not have permission to change People.");
  }
  return context;
}

// Adding, renaming or archiving a field changes everyone's form, so it is for Owners and Admins.
export async function requireFieldManager(workspaceSlug: string) {
  const context = await requireMayapPeopleView(workspaceSlug);
  if (context.role !== "OWNER" && context.role !== "ADMIN") throw new WorkspaceAuthorizationError(403, "Only an Owner or Admin can change fields.");
  return context;
}

// A file of the whole directory leaves the app, so only Owners and Admins can take one.
const mayExport = (context: WorkspaceContext) => context.role === "OWNER" || context.role === "ADMIN";

export async function requirePeopleExport(workspaceSlug: string) {
  const context = await requireMayapPeopleView(workspaceSlug);
  if (!mayExport(context)) throw new WorkspaceAuthorizationError(403, "Only an Owner or Admin can export People.");
  return context;
}

// For the screen only: which buttons to show. The routes still check every time.
export async function loadPeoplePermissions(context: WorkspaceContext): Promise<PeoplePermissionsView> {
  const grants = await loadGrants(context);
  return { canCreate: canPerformPeopleAction(context.role, "CREATE", grants), canEdit: canPerformPeopleAction(context.role, "EDIT", grants), canExport: mayExport(context), canImport: mayExport(context) };
}
