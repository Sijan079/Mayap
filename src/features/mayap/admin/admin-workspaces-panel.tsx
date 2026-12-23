"use client";

import { Loader2, Power, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { btnBase, btnPrimary, btnSecondary, card, field } from "@/features/mayap/ui/styles";
import type { AdminWorkspaceRow } from "./workspace-types";

const dangerButton = `${btnBase} bg-my-danger text-my-on-danger hover:opacity-90`;

export default function AdminWorkspacesPanel() {
  const [rows, setRows] = useState<AdminWorkspaceRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminWorkspaceRow | null>(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const response = await fetch("/api/admin/workspaces");
      if (!response.ok) throw new Error("load failed");
      const body = (await response.json()) as { items: AdminWorkspaceRow[] };
      if (ticket === latest.current) {
        setRows(body.items);
        setFailed(false);
      }
    } catch {
      if (ticket === latest.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the list once when the tab opens
    void load();
  }, [load]);

  async function toggle(row: AdminWorkspaceRow) {
    setBusy(row.id);
    try {
      const response = await fetch(`/api/admin/workspaces/${encodeURIComponent(row.id)}/${row.active ? "deactivate" : "activate"}`, { method: "POST" });
      if (!response.ok) throw new Error("save failed");
      await load();
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  function toggleLabel(row: AdminWorkspaceRow) {
    return row.active ? "Turn off" : "Turn on";
  }

  return (
    <>
      {failed ? <p role="alert" className="m-0 text-my-danger">Something went wrong. Try again.</p> : null}
      <div className={`${card} overflow-hidden`}>
        {rows === null ? (
          <div role="status" aria-label="Loading workspaces" aria-busy="true" className="flex flex-col">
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
              {rows.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 border-t border-my-line px-4 py-3 first:border-t-0">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-semibold">{row.name}{row.active ? null : <span className="ml-2 text-sm font-medium text-my-ink-muted">Off</span>}</span>
                    <span className="truncate text-[15px] text-my-ink-mid">{row.owner}</span>
                  </span>
                  <span className="flex shrink-0 gap-2">
                    {row.active ? null : (
                      <button type="button" aria-label={`Delete ${row.name}`} title="Delete" disabled={busy === row.id} onClick={() => setDeleting(row)} className={`${btnSecondary} h-12 w-12 !px-0 text-my-danger`}><Trash2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
                    )}
                    <button type="button" aria-label={`${toggleLabel(row)} ${row.name}`} title={toggleLabel(row)} disabled={busy === row.id} onClick={() => void toggle(row)} className={`${row.active ? btnSecondary : btnPrimary} h-12 w-12 !px-0`}><Power className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
                  </span>
                </li>
              ))}
              {rows.length === 0 ? <li className="px-4 py-8 text-my-ink-muted">No workspaces.</li> : null}
            </ul>
            <div className="hidden md:block">
              <table className="w-full border-collapse">
                <thead className="bg-my-sand text-sm font-medium text-my-ink-mid">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left">Workspace</th>
                    <th scope="col" className="px-4 py-3 text-center">Owner</th>
                    <th scope="col" className="px-4 py-3 text-center">People</th>
                    <th scope="col" className="px-4 py-3 text-center">Status</th>
                    <th scope="col" className="w-[300px] px-6 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-t border-my-line">
                      <td className="px-6 py-3.5 font-semibold">{row.name}</td>
                      <td className="max-w-[260px] truncate px-4 py-3.5 text-center text-[15px] text-my-ink-mid">{row.owner}</td>
                      <td className="px-4 py-3.5 text-center text-[15px] text-my-ink-mid">{row.members}</td>
                      <td className="px-4 py-3.5 text-center text-[15px] text-my-ink-mid">{row.active ? "On" : "Off"}</td>
                      <td className="px-6 py-3.5">
                        <span className="flex justify-end gap-2 whitespace-nowrap">
                          {row.active ? null : (
                            <button type="button" disabled={busy === row.id} onClick={() => setDeleting(row)} className={`${btnSecondary} min-h-11 whitespace-nowrap px-3.5 text-my-danger`}><Trash2 className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />Delete</button>
                          )}
                          <button type="button" disabled={busy === row.id} onClick={() => void toggle(row)} className={`${row.active ? btnSecondary : btnPrimary} min-h-11 whitespace-nowrap px-3.5`}><Power className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />{toggleLabel(row)}</button>
                        </span>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 ? <tr><td colSpan={5} className="px-6 py-8 text-my-ink-muted">No workspaces.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      {deleting ? <DeleteDialog row={deleting} onClose={() => setDeleting(null)} onDeleted={() => { setDeleting(null); void load(); }} /> : null}
    </>
  );
}

function DeleteDialog({ row, onClose, onDeleted }: { row: AdminWorkspaceRow; onClose: () => void; onDeleted: () => void }) {
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function remove(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || typed !== row.name) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/workspaces/${encodeURIComponent(row.id)}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirmName: typed }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not delete the workspace.");
      }
      onDeleted();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not delete the workspace.");
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="delete-title" onClick={(event) => event.stopPropagation()} className="flex w-full max-w-[480px] flex-col gap-6 rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:shadow-my-popover">
        <h2 id="delete-title" className="m-0 text-[22px] font-bold leading-7">Delete {row.name}?</h2>
        <form onSubmit={remove} className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <p className="m-0 text-[17px]">This removes its people, teams and members for good. It cannot be undone.</p>
            <label className="flex flex-col gap-2 font-semibold">
              Type the workspace name to confirm
              <input type="text" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} className={`${field} font-normal`} placeholder={row.name} />
            </label>
            {error ? <span role="alert" className="text-sm font-semibold text-my-danger">{error}</span> : null}
          </div>
          <div className="flex justify-between gap-3">
            <button type="button" onClick={onClose} className={btnSecondary}>
              <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              Cancel
            </button>
            <button type="submit" disabled={sending || typed !== row.name} className={dangerButton}>
              {sending ? <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" /> : <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />}
              Delete
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
