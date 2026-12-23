const TONES: Record<string, string> = {
  "Sunday School": "bg-my-brand-tint text-my-brand",
  Fellowship: "bg-my-warning-wash text-my-warning",
};
export const typeTone = (name: string) => TONES[name] ?? "bg-my-sand text-my-ink-mid";

export const eventsUrl = (workspaceSlug: string) => `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/events`;

// Returns "" when it worked, else what to tell the person.
export async function send(url: string, method: "POST" | "PATCH", body?: object): Promise<string> {
  try {
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
    if (response.ok) return "";
    return ((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? "Something went wrong.";
  } catch {
    return "No connection.";
  }
}

export const shortDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
