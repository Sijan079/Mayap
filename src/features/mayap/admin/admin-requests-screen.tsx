"use client";

import { Check, X } from "lucide-react";
import { useRef, useState } from "react";
import { HeaderAccountMenu, type AccountInfo } from "@/features/mayap/app/account-menu";
import { MayapLogo } from "@/features/mayap/ui/logo";
import { btnPrimary, btnSecondary, card } from "@/features/mayap/ui/styles";
import AdminWorkspacesPanel from "./admin-workspaces-panel";
import { REQUEST_TABS } from "./admin-view";
import type { AdminRequestsResult } from "./request-types";

export default function AdminRequestsScreen({ initial, account }: { initial: AdminRequestsResult; account: AccountInfo }) {
  const [result, setResult] = useState(initial);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [view, setView] = useState<"requests" | "workspaces">("requests");

  async function decide(id: string, action: "approve" | "reject") {
    setBusy(id);
    try {
      const response = await fetch(`/api/admin/workspace-requests/${encodeURIComponent(id)}/${action}`, { method: "POST" });
      // 409 means someone already decided it: the refreshed list shows where it went.
      if (!response.ok && response.status !== 409) throw new Error("save failed");
      await choose("pending");
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  async function choose(tabId: string) {
    const ticket = ++latest.current;
    setLoading(tabId);
    try {
      const response = await fetch(`/api/admin/workspace-requests?status=${encodeURIComponent(tabId)}`);
      if (!response.ok) throw new Error("load failed");
      const next = (await response.json()) as AdminRequestsResult;
      if (ticket === latest.current) {
        setResult(next);
        setFailed(false);
      }
    } catch {
      if (ticket === latest.current) setFailed(true);
    } finally {
      if (ticket === latest.current) setLoading(null);
    }
  }

  const count = (tabId: string) => (tabId === "pending" ? result.counts.pending : tabId === "approved" ? result.counts.approved : result.counts.rejected);

  return (
    <div className="mayap min-h-dvh">
      <header className="border-b border-my-line bg-my-card">
        <div className="mx-auto flex min-h-[72px] max-w-[1120px] items-center justify-between gap-3 px-4 sm:px-6">
          <span className="flex items-center gap-3">
            <MayapLogo size={32} />
            <span className="border-l border-my-line pl-3 text-[15px] font-medium text-my-ink-mid">Admin</span>
          </span>
          <HeaderAccountMenu account={account} isPlatformAdmin showWorkspaces />
        </div>
      </header>

      <main className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 py-8 sm:px-6 md:py-12">
        <h1 className="m-0 text-2xl font-semibold leading-[32px] sm:text-[30px] sm:leading-[38px]">{view === "requests" ? "Workspace requests" : "Workspaces"}</h1>
        <div role="tablist" aria-label="Admin section" className="flex gap-2">
          {(["requests", "workspaces"] as const).map((id) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={`min-h-11 rounded-[10px] px-4 text-base font-semibold transition-colors ${view === id ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand hover:text-my-ink"}`}>
              {id === "requests" ? "Requests" : "Workspaces"}
            </button>
          ))}
        </div>
        {view === "workspaces" ? <AdminWorkspacesPanel /> : null}
        {view === "requests" && failed ? <p role="alert" className="m-0 text-my-danger">Something went wrong. Try again.</p> : null}
        {view === "requests" ? (
        <div className={`${card} overflow-hidden`}>
          <div role="tablist" aria-label="Request status" className="flex gap-1 overflow-x-auto border-b border-my-line px-2 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden">
            {REQUEST_TABS.map((tab) => {
              const selected = loading ? loading === tab.id : result.status === tab.status;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => void choose(tab.id)}
                  className={`min-h-[52px] shrink-0 whitespace-nowrap rounded-t-[10px] border-0 border-b-[3px] bg-transparent px-3 text-base transition-colors hover:bg-my-sand ${selected ? "border-my-brand font-semibold text-my-ink" : "border-transparent font-medium text-my-ink-mid hover:text-my-ink"}`}
                >
                  {tab.label} <span className={selected ? "text-my-brand" : "text-my-ink-muted"}>{count(tab.id)}</span>
                </button>
              );
            })}
          </div>
          {loading ? (
            <div role="status" aria-label="Loading requests" aria-busy="true" className="flex flex-col">
              {[0, 1, 2].map((n) => (
                <div key={n} className="flex items-center justify-between gap-3 border-t border-my-line px-4 py-3.5 first:border-t-0 md:px-6">
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="h-4 w-40 rounded bg-my-sand motion-safe:animate-pulse" />
                    <span className="h-3.5 w-56 max-w-full rounded bg-my-sand motion-safe:animate-pulse" />
                  </span>
                  <span className="h-11 w-24 rounded-[10px] bg-my-sand motion-safe:animate-pulse md:w-52" />
                </div>
              ))}
            </div>
          ) : (
            <>
          <ul className="m-0 flex list-none flex-col p-0 md:hidden">
            {result.items.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 border-t border-my-line px-4 py-3 first:border-t-0">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate font-semibold">{row.workspaceName}</span>
                  <span className="truncate text-[15px] text-my-ink-mid">{row.requestedBy}</span>
                </span>
                {result.status === "PENDING" ? (
                  <span className="flex shrink-0 gap-2">
                    <button type="button" aria-label={`Reject ${row.workspaceName}`} title="Reject" disabled={busy === row.id} onClick={() => void decide(row.id, "reject")} className={`${btnSecondary} h-12 w-12 !px-0`}><X className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" /></button>
                    <button type="button" aria-label={`Approve ${row.workspaceName}`} title="Approve" disabled={busy === row.id} onClick={() => void decide(row.id, "approve")} className={`${btnPrimary} h-12 w-12 !px-0`}><Check className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" /></button>
                  </span>
                ) : null}
              </li>
            ))}
            {result.items.length === 0 ? <li className="px-4 py-8 text-my-ink-muted">No requests.</li> : null}
          </ul>
          <div className="hidden md:block">
            <table className="w-full border-collapse">
              <thead className="bg-my-sand text-sm font-medium text-my-ink-mid">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left">Workspace</th>
                  <th scope="col" className="px-4 py-3 text-center">Church</th>
                  <th scope="col" className="px-4 py-3 text-center">Requested by</th>
                  <th scope="col" className="px-4 py-3 text-center">Date</th>
                  <th scope="col" className="w-[230px] px-6 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((row) => (
                  <tr key={row.id} className="border-t border-my-line">
                    <td className="px-6 py-3.5">
                      <span className="flex flex-col gap-0.5">
                        <span className="font-semibold">{row.workspaceName}</span>
                        {row.purpose ? <span className="text-sm text-my-ink-mid">{row.purpose}</span> : null}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center text-my-ink-mid">{row.churchName}</td>
                    <td className="max-w-[260px] truncate px-4 py-3.5 text-center text-[15px] text-my-ink-mid">{row.requestedBy}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center text-[15px] text-my-ink-mid">{row.date}</td>
                    <td className="px-6 py-3.5">
                      {result.status === "PENDING" ? (
                        <span className="flex justify-end gap-2">
                          <button type="button" disabled={busy === row.id} onClick={() => void decide(row.id, "reject")} className={`${btnSecondary} min-h-11 px-3.5`}><X className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />Reject</button>
                          <button type="button" disabled={busy === row.id} onClick={() => void decide(row.id, "approve")} className={`${btnPrimary} min-h-11 px-3.5`}><Check className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />Approve</button>
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {result.items.length === 0 ? <tr><td colSpan={5} className="px-6 py-8 text-my-ink-muted">No requests.</td></tr> : null}
              </tbody>
            </table>
          </div>
            </>
          )}
        </div>
        ) : null}
      </main>
    </div>
  );
}
