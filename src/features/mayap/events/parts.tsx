import { jsonBody, request } from "@/features/mayap/ui/request";

const TONES: Record<string, string> = {
  "Sunday School": "bg-my-brand-tint text-my-brand",
  Fellowship: "bg-my-warning-wash text-my-warning",
};
export const typeTone = (name: string) => TONES[name] ?? "bg-my-sand text-my-ink-mid";

export const eventsUrl = (workspaceSlug: string) => `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/events`;

// Returns "" when it worked, else what to tell the person.
export async function send(what: string, url: string, method: "POST" | "PATCH", body: object = {}): Promise<string> {
  try {
    await request(what, url, jsonBody(method, body));
    return "";
  } catch (failure) {
    return (failure as Error).message;
  }
}

export const shortDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
