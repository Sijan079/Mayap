// Pure helpers for the platform admin screen. No database here.

export const REQUEST_TABS = [
  { id: "pending", status: "PENDING", label: "Pending" },
  { id: "approved", status: "APPROVED", label: "Approved" },
  { id: "rejected", status: "REJECTED", label: "Not approved" },
] as const;

export type RequestStatus = (typeof REQUEST_TABS)[number]["status"];

// The status comes from a fixed list; any other value means Pending.
export function parseRequestTab(value: string | null | undefined): RequestStatus {
  const text = (value ?? "").toLowerCase();
  return REQUEST_TABS.find((tab) => tab.id === text)?.status ?? "PENDING";
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function requestDate(date: Date) {
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}
