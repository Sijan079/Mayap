const BASE_URL = typeof window !== "undefined"
  ? ""
  : (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000");
const recentErrorReports = new Map<string, number>();

export class ApiError extends Error {
  status: number;
  path?: string;
  requestId?: string;

  constructor(message: string, status: number, details?: { path?: string; requestId?: string }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.path = details?.path;
    this.requestId = details?.requestId;
  }
}

function buildUrl(path: string) {
  path = workspaceApiPath(path);

  return `${BASE_URL}${path}`;
}

export function reportClientError(error: unknown, path?: string) {
  if (typeof window === "undefined") return;

  const message = error instanceof Error && error.message ? error.message : "Request failed.";
  const apiError = error instanceof ApiError ? error : undefined;
  const errorPath = apiError?.path ?? path;
  const reportKey = `${errorPath ?? "client"}:${apiError?.status ?? "network"}:${message}`;
  const now = Date.now();
  if ((recentErrorReports.get(reportKey) ?? 0) > now - 10_000) return;
  recentErrorReports.set(reportKey, now);
  window.dispatchEvent(new CustomEvent("worshipflow:error", {
    detail: {
      message: message.slice(0, 500),
      path: errorPath,
      status: apiError?.status,
      requestId: apiError?.requestId,
    },
  }));
}

export function workspaceApiPath(path: string) {
  if (typeof window === "undefined" || !path.startsWith("/api/") || path.startsWith("/api/workspaces/") || path.startsWith("/api/auth/")) {
    return path;
  }

  const match = window.location.pathname.match(/^\/w\/([^/]+)/);
  return match ? `/api/workspaces/${encodeURIComponent(match[1])}${path.slice("/api".length)}` : path;
}

function buildHeaders(options?: RequestInit) {
  const headers = { ...(options?.headers || {}) } as Record<string, string>;

  // If it's a FormData body, let the browser set the Content-Type automatically (including boundary)
  if (!(options?.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  return headers;
}

async function fetchOrThrow(path: string, options?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(buildUrl(path), {
      ...options,
      headers: buildHeaders(options),
    });
  } catch (error) {
    reportClientError(error, path);
    throw error;
  }

  if (response.ok) {
    return response;
  }

  const errorData = await response.json().catch(() => ({}));
  const message = typeof errorData.error === "string" ? errorData.error : `Request failed with status ${response.status}`;
  const error = new ApiError(message, response.status, {
    path,
    requestId: response.headers.get("x-vercel-id") ?? response.headers.get("x-request-id") ?? undefined,
  });
  reportClientError(error, path);
  throw error;
}

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetchOrThrow(path, options);
  return response.json() as Promise<T>;
}

export type ErrorNotificationRecord = {
  id: string;
  message: string;
  details: string;
  page: string;
  createdAt: string;
};

export function fetchErrorNotifications() {
  return apiFetch<ErrorNotificationRecord[]>("/api/error-notifications");
}

export function createErrorNotification(payload: Pick<ErrorNotificationRecord, "message" | "details" | "page">) {
  return apiFetch<ErrorNotificationRecord>("/api/error-notifications", { method: "POST", body: JSON.stringify(payload) });
}

export function removeErrorNotification(id: string) {
  return apiFetch<{ success: true }>(`/api/error-notifications/${encodeURIComponent(id)}`, { method: "DELETE", keepalive: true });
}

export function clearErrorNotifications() {
  return apiFetch<{ success: true; deleted: number }>("/api/error-notifications", { method: "DELETE" });
}


export function triggerBrowserDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export type WorkspaceSettingsRecord = { id: string; slug: string; name: string; logoDataUrl: string | null };
export type WorkspaceIntegrationRecord = {
  provider: "OPENAI" | "GEMINI";
  enabled: boolean;
  apiKeyConfigured: boolean;
  extractorModel: string | null;
  backgroundImageModel: string | null;
  backgroundVideoModel: string | null;
};

