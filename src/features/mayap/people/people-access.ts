import { hasModuleAction } from "@/lib/event-access";
import { requireWorkspaceContext, WorkspaceAuthorizationError } from "@/lib/security-context";
import { canPerformPeopleAction } from "@/features/people/people-access-rules";

// Every People and Teams read goes through here: an active member of this workspace with the People view grant.
export async function requireMayapPeopleView(workspaceSlug: string) {
  const context = await requireWorkspaceContext(workspaceSlug);
  const view = await hasModuleAction(context, "PEOPLE", "VIEW");
  if (!canPerformPeopleAction(context.role, "VIEW", { VIEW: view, CREATE: false, EDIT: false })) {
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
