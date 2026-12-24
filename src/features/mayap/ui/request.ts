import { showSaved } from "./saved-store.ts";

// Asks the server for something. When it fails, the error says what went wrong and what to do next.
export async function request(what: string, url: string, init?: RequestInit): Promise<Response> {
  // A new save starts: the last one's message must not sit beside this one's error.
  if (init?.method) showSaved("");
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (failure) {
    if ((failure as Error).name === "AbortError") throw failure;
    throw new Error(`Could not ${what}. Check your connection, then try again.`);
  }
  if (response.ok) return response;
  if (response.status === 401) throw new Error(`Could not ${what}. You are signed out. Sign in from another tab, then try again.`);
  if (response.status >= 500) throw new Error(`Could not ${what}. The server had a problem. Try again in a minute.`);
  const reason = ((await response.json().catch(() => null)) as { error?: string } | null)?.error;
  if (!reason) throw new Error(`Could not ${what}. Try again.`);
  throw new Error(response.status === 404 ? `${reason} Reload the page.` : reason);
}

// A list read again after a save. The save already worked, so null only means the list is a little old.
export const readJson = <T,>(url: string) => fetch(url, { cache: "no-store" }).then((response) => (response.ok ? (response.json() as Promise<T>) : null)).catch(() => null);

export const jsonBody = (method: "POST" | "PATCH" | "DELETE", body: object): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
