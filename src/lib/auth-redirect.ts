export function getAuthRedirectUrl(origin: string, nextPath: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
}

export function getAuthCallbackRecoveryUrl(requestUrl: string) {
  const url = new URL(requestUrl);

  if (url.pathname !== "/" || !url.searchParams.get("code")) return null;

  url.pathname = "/auth/callback";
  return url.toString();
}

// The page to go to after sign-in. Only a same-site path is allowed; anything else goes to Workspaces.
// A backslash or control character is rejected because browsers read `/\evil.com` as `//evil.com`.
export function safeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/workspaces";
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return "/workspaces";
  return value;
}
