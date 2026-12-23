"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { MayapLogo } from "@/features/mayap/ui/logo";
import { btnSecondary, card } from "@/features/mayap/ui/styles";
import { REQUEST_TABS } from "./admin-view";
import type { AdminRequestsResult } from "./request-types";

// Lists requests. Approve and Reject stay disabled until their routes exist.

export default function AdminRequestsScreen({ initial }: { initial: AdminRequestsResult }) {
  const [result, setResult] = useState(initial);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  async function choose(tabId: string) {
    const ticket = ++latest.current;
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
    }
  }

  const count = (tabId: string) => (tabId === "pending" ? result.counts.pending : tabId === "approved" ? result.counts.approved : result.counts.rejected);

  return (
    <div className="mayap min-h-dvh">
      <header className="border-b border-my-line bg-my-card">
        <div className="mx-auto flex min-h-[72px] max-w-[1120px] items-center justify-between gap-4 px-6">
          <span className="flex items-center gap-3">
            <MayapLogo size={32} />
            <span className="border-l border-my-line pl-3 text-[15px] font-medium text-my-ink-mid">Admin</span>
          </span>
          <Link href="/workspaces" className="inline-flex min-h-11 items-center font-semibold text-my-brand no-underline">My workspaces</Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1120px] flex-col gap-6 px-6 py-12">
        <h1 className="m-0 text-[30px] font-semibold leading-[38px]">Workspace requests</h1>
        {failed ? <p role="alert" className="m-0 text-my-ink-mid">Could not load requests.</p> : null}
        <div className={`${card} overflow-hidden`}>
          <div role="tablist" aria-label="Request status" className="flex gap-1 border-b border-my-line px-4">
            {REQUEST_TABS.map((tab) => {
              const selected = result.status === tab.status;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => void choose(tab.id)}
                  className={`min-h-[52px] border-0 border-b-[3px] bg-transparent px-3 text-base ${selected ? "border-my-brand font-semibold text-my-ink" : "border-transparent font-medium text-my-ink-mid"}`}
                >
                  {tab.label} <span className={selected ? "text-my-brand" : "text-my-ink-muted"}>{count(tab.id)}</span>
                </button>
              );
            })}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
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
                          <button type="button" disabled className={`${btnSecondary} min-h-11 px-3.5`}><X className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />Reject</button>
                          <button type="button" disabled className={`${btnSecondary} min-h-11 px-3.5`}><Check className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />Approve</button>
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {result.items.length === 0 ? <tr><td colSpan={5} className="px-6 py-8 text-my-ink-muted">No requests.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
