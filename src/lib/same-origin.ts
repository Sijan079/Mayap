// Defence in depth for state-changing admin routes: a browser request from another site is refused.
// Requests with neither header (scripts, tests) pass: they cannot ride on a signed-in browser session.
export function isSameOriginRequest(headers: { secFetchSite: string | null; origin: string | null; host: string | null }) {
  if (headers.secFetchSite && headers.secFetchSite !== "same-origin" && headers.secFetchSite !== "none") return false;
  if (headers.origin) {
    try {
      return new URL(headers.origin).host === headers.host;
    } catch {
      return false;
    }
  }
  return true;
}
