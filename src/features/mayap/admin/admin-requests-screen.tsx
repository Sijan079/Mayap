"use client";

import { Check, X } from "lucide-react";
import { useRef, useState } from "react";
import { HeaderAccountMenu, type AccountInfo } from "@/features/mayap/app/account-menu";
import { RowsSkeleton } from "@/features/mayap/ui/page-skeleton";
import { BusyIcon, Problem, Tabs } from "@/features/mayap/ui/parts";
import { request } from "@/features/mayap/ui/request";
import { SavedMessage, showSaved } from "@/features/mayap/ui/saved";
import { btnSecondary, btnTonal, card, page, tableHead, title } from "@/features/mayap/ui/styles";
import { usePending } from "@/features/mayap/ui/use-pending";
import TopBar from "@/features/mayap/ui/top-bar";
import AdminWorkspacesPanel from "./admin-workspaces-panel";
import { REQUEST_TABS } from "./admin-view";
import type { AdminRequestsResult } from "./request-types";

type RequestTabId = (typeof REQUEST_TABS)[number]["id"];

export default function AdminRequestsScreen({ initial, account }: { initial: AdminRequestsResult; account: AccountInfo }) {
  const [result, setResult] = useState(initial);
  const [problem, setProblem] = useState("");
  const latest = useRef(0);
  const { run, pending } = usePending();
  const deciding = (id: string) => pending(`approve ${id}`) || pending(`reject ${id}`);
  const [loading, setLoading] = useState<RequestTabId | null>(null);
  const [view, setView] = useState<"requests" | "workspaces">("requests");

  async function decide(id: string, action: "approve" | "reject") {
    if (deciding(id)) return;
    await run(`${action} ${id}`, () => send(id, action));
  }

  async function send(id: string, action: "approve" | "reject") {
    setProblem("");
    try {
      await request(`${action} the request`, `/api/admin/workspace-requests/${encodeURIComponent(id)}/${action}`, { method: "POST" });
      showSaved(action === "approve" ? "Approved" : "Rejected");
      await choose("pending");
    } catch (failure) {
      // Someone else may have decided it already: the refreshed list shows where it went.
      await choose("pending");
      setProblem((failure as Error).message);
    }
  }

  async function choose(tabId: RequestTabId) {
    const ticket = ++latest.current;
    setLoading(tabId);
    try {
      const response = await request("load the requests", `/api/admin/workspace-requests?status=${encodeURIComponent(tabId)}`);
      const next = (await response.json()) as AdminRequestsResult;
      if (ticket === latest.current) {
        setResult(next);
        setProblem("");
      }
    } catch (failure) {
      if (ticket === latest.current) setProblem((failure as Error).message);
    } finally {
      if (ticket === latest.current) setLoading(null);
    }
  }

  const count = (tabId: RequestTabId) => (tabId === "pending" ? result.counts.pending : tabId === "approved" ? result.counts.approved : result.counts.rejected);

  return (
    <div className="mayap min-h-dvh">
      <SavedMessage />
      <TopBar admin><HeaderAccountMenu account={account} isPlatformAdmin showWorkspaces /></TopBar>

      <main className={page}>
        <h1 className={title}>{view === "requests" ? "Workspace requests" : "Workspaces"}</h1>
        <Tabs label="Admin section" items={[{ id: "requests", name: "Requests" }, { id: "workspaces", name: "Workspaces" }]} value={view} onChange={setView} />
        {view === "workspaces" ? <AdminWorkspacesPanel /> : (
        <>
        <Problem text={problem} />
        <Tabs label="Request status" items={REQUEST_TABS.map((tab) => ({ id: tab.id, name: tab.label, count: count(tab.id) }))} value={loading ?? REQUEST_TABS.find((tab) => tab.status === result.status)?.id ?? REQUEST_TABS[0].id} onChange={(id) => void choose(id)} />
        {loading ? <RowsSkeleton label="Loading requests" /> : (
        <div className={`${card} overflow-hidden`}>
          <ul className="m-0 list-none divide-y divide-my-line p-0 md:hidden">
            {result.items.map((row) => (
              <li key={row.id} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-semibold">{row.workspaceName}</span>
                  <span className="truncate text-sm text-my-ink-muted">{row.requestedBy}</span>
                </span>
                {result.status === "PENDING" ? (
                  <span className="flex shrink-0 gap-2">
                    <button type="button" aria-label={`Reject ${row.workspaceName}`} title="Reject" disabled={deciding(row.id)} aria-busy={pending(`reject ${row.id}`)} onClick={() => void decide(row.id, "reject")} className={`${btnSecondary} h-12 w-12 !px-0`}><BusyIcon busy={pending(`reject ${row.id}`)} Icon={X} /></button>
                    <button type="button" aria-label={`Approve ${row.workspaceName}`} title="Approve" disabled={deciding(row.id)} aria-busy={pending(`approve ${row.id}`)} onClick={() => void decide(row.id, "approve")} className={`${btnTonal} h-12 w-12 !px-0`}><BusyIcon busy={pending(`approve ${row.id}`)} Icon={Check} /></button>
                  </span>
                ) : null}
              </li>
            ))}
            {result.items.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No requests.</li> : null}
          </ul>
          <div className="hidden md:block">
            <table className="w-full border-collapse">
              <thead className={tableHead}>
                <tr>
                  <th scope="col" className="px-4 py-3 text-left">Workspace</th>
                  <th scope="col" className="px-4 py-3 text-center">Church</th>
                  <th scope="col" className="px-4 py-3 text-center">Requested by</th>
                  <th scope="col" className="px-4 py-3 text-center">Date</th>
                  <th scope="col" className="w-[230px] px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((row) => (
                  <tr key={row.id} className="border-t border-my-line hover:bg-my-sand">
                    <td className="px-4 py-3">
                      <span className="flex flex-col gap-0.5">
                        <span className="font-semibold">{row.workspaceName}</span>
                        {row.purpose ? <span className="text-sm text-my-ink-mid">{row.purpose}</span> : null}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-my-ink-mid">{row.churchName}</td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-center text-my-ink-mid">{row.requestedBy}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-center text-my-ink-mid">{row.date}</td>
                    <td className="px-4 py-3">
                      {result.status === "PENDING" ? (
                        <span className="flex justify-end gap-2">
                          <button type="button" disabled={deciding(row.id)} aria-busy={pending(`reject ${row.id}`)} onClick={() => void decide(row.id, "reject")} className={`${btnSecondary} min-h-11 px-4`}><BusyIcon busy={pending(`reject ${row.id}`)} Icon={X} />Reject</button>
                          <button type="button" disabled={deciding(row.id)} aria-busy={pending(`approve ${row.id}`)} onClick={() => void decide(row.id, "approve")} className={`${btnTonal} min-h-11 px-4`}><BusyIcon busy={pending(`approve ${row.id}`)} Icon={Check} />Approve</button>
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {result.items.length === 0 ? <tr><td colSpan={5} className="px-4 py-6 text-my-ink-muted">No requests.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
        )}
        </>
        )}
      </main>
    </div>
  );
}
