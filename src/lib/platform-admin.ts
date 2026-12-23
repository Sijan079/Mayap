import { isSameOriginRequest } from "./same-origin.ts";
import { requireAuthenticatedUser, WorkspaceAuthorizationError } from "./security-context.ts";

// Platform admins run the whole product (approve new workspaces). It is a stored flag on the user, set by hand.
export async function requirePlatformAdmin() {
  const user = await requireAuthenticatedUser();
  if (!user.isPlatformAdmin) {
    throw new WorkspaceAuthorizationError(403, "You do not have permission to do this.");
  }
  return user;
}

// Call first in every route that changes something.
export function requireSameOrigin(request: Request) {
  const headers = request.headers;
  if (!isSameOriginRequest({ secFetchSite: headers.get("sec-fetch-site"), origin: headers.get("origin"), host: headers.get("x-forwarded-host") ?? headers.get("host") })) {
    throw new WorkspaceAuthorizationError(403, "Request refused.");
  }
}
