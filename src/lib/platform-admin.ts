import { requireAuthenticatedUser, WorkspaceAuthorizationError } from "./security-context.ts";

// Platform admins run the whole product (approve new workspaces). It is a stored flag on the user, set by hand.
export async function requirePlatformAdmin() {
  const user = await requireAuthenticatedUser();
  if (!user.isPlatformAdmin) {
    throw new WorkspaceAuthorizationError(403, "You do not have permission to do this.");
  }
  return user;
}
