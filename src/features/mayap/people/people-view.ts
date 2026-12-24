// Pure helpers for the People and Teams screens: labels and list parameters. No database here.

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
export const MAX_SEARCH_LENGTH = 80;

export type ListParams = { search: string; teamId: string; archived: boolean; page: number; pageSize: number };

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const STATUS_LABELS: Record<string, string> = {
  VISITOR: "Visitor",
  REGULAR: "Regular",
  MEMBER: "Member",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

export function fullName(firstName: string, lastName: string) {
  return [firstName, lastName].map((part) => part.trim()).filter(Boolean).join(" ");
}

export function addedLabel(date: Date) {
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export function birthdayLabel(date: Date | null) {
  return date ? `${LONG_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}` : "";
}

export function teamsLabel(labels: string[]) {
  if (labels.length === 0) return "No team";
  return [...labels].sort((a, b) => a.localeCompare(b)).join(", ");
}

export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}

function positiveInt(value: string | null, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

export function parseListParams(params: URLSearchParams): ListParams {
  return {
    search: (params.get("search") ?? "").trim().slice(0, MAX_SEARCH_LENGTH),
    teamId: (params.get("teamId") ?? "").trim().slice(0, 64),
    archived: params.get("archived") === "1",
    page: positiveInt(params.get("page"), 1),
    pageSize: Math.min(positiveInt(params.get("pageSize"), DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE),
  };
}

export const ARCHIVED_FILTER = "archived";

// The tab named in the address (?team=), or "" for All when it is not one this person can open.
export function peopleFilter(value: unknown, teams: { id: string }[], canSeeArchived: boolean): string {
  if (value === ARCHIVED_FILTER) return canSeeArchived ? value : "";
  return typeof value === "string" && (value === "none" || teams.some((team) => team.id === value)) ? value : "";
}

export function pageWindow(page: number, pageSize: number, total: number) {
  if (total === 0) return { from: 0, to: 0 };
  return { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total) };
}
