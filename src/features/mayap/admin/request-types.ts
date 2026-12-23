export type AdminRequestRow = {
  id: string;
  workspaceName: string;
  churchName: string;
  purpose: string;
  requestedBy: string;
  date: string;
};

export type AdminRequestsResult = {
  status: "PENDING" | "APPROVED" | "REJECTED";
  items: AdminRequestRow[];
  counts: { pending: number; approved: number; rejected: number };
};
