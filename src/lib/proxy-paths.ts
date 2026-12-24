const PUBLIC_PATH_PREFIXES = [
  "/",
  "/_next",
  "/favicon.ico",
  "/login",
  "/mockups",
  "/auth/callback",
  "/api/auth/login",
  "/captions/live",
  "/api/captions/live",
  // Install files and brand images: fetched without cookies by phones and the sign-in page.
  "/manifest.webmanifest",
  "/icon.png",
  "/icons",
  "/brand",
];

export function isPublicPathForProxy(pathname: string) {
  // Machine-to-machine endpoint authenticates its scheduler secret in the handler.
  if (pathname === "/api/internal/keep-alive") return true;
  return PUBLIC_PATH_PREFIXES.some((prefix) => prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isGlobalApiPathForProxy(pathname: string) {
  // Not tied to one workspace: the proxy still requires a signed-in session for it.
  return pathname === "/api/health" || pathname === "/api/workspace-requests" || pathname === "/api/admin/workspace-requests"
    || /^\/api\/invitations\/[^/]+\/accept$/.test(pathname)
    || /^\/api\/admin\/workspaces(\/[^/]+(\/(activate|deactivate))?)?$/.test(pathname)
    || /^\/api\/admin\/workspace-requests\/[^/]+\/(approve|reject)$/.test(pathname);
}
