"use client";

import { Power, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { RowsSkeleton } from "@/features/mayap/ui/page-skeleton";
import { BusyIcon, Dialog, Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { jsonBody, request } from "@/features/mayap/ui/request";
import { showSaved } from "@/features/mayap/ui/saved";
import { btnSecondary, btnTonal, card, field, icon, label, tableHead } from "@/features/mayap/ui/styles";
import { usePending } from "@/features/mayap/ui/use-pending";
import type { AdminWorkspaceRow } from "./workspace-types";

export default function AdminWorkspacesPanel() {
  const [rows, setRows] = useState<AdminWorkspaceRow[] | null>(null);
  const [problem, setProblem] = useState("");
  const { run, pending } = usePending();
  const [deleting, setDeleting] = useState<AdminWorkspaceRow | null>(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const response = await request("load the workspaces", "/api/admin/workspaces");
      const body = (await response.json()) as { items: AdminWorkspaceRow[] };
      if (ticket === latest.current) {
        setRows(body.items);
        setProblem("");
      }
    } catch (failure) {
      if (ticket === latest.current) setProblem((failure as Error).message);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the list once when the tab opens
    void load();
  }, [load]);

  const toggle = (row: AdminWorkspaceRow) => run(row.id, () => turn(row));
  async function turn(row: AdminWorkspaceRow) {
    setProblem("");
    try {
      await request(`turn ${row.active ? "off" : "on"} ${row.name}`, `/api/admin/workspaces/${encodeURIComponent(row.id)}/${row.active ? "deactivate" : "activate"}`, { method: "POST" });
      showSaved(row.active ? "Turned off" : "Turned on");
      await load();
    } catch (failure) {
      setProblem((failure as Error).message);
    }
  }

  function toggleLabel(row: AdminWorkspaceRow) {
    return row.active ? "Turn off" : "Turn on";
  }

  return (
    <>
      <Problem text={problem} />
      {rows === null ? (problem ? null : <RowsSkeleton label="Loading workspaces" />) : (
      <div className={`${card} overflow-hidden`}>
            <ul className="m-0 list-none divide-y divide-my-line p-0 md:hidden">
              {rows.map((row) => (
                <li key={row.id} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate font-semibold">{row.name}{row.active ? null : <span className="ml-2 text-sm font-medium text-my-ink-muted">Off</span>}</span>
                    <span className="truncate text-sm text-my-ink-muted">{row.owner}</span>
                  </span>
                  <span className="flex shrink-0 gap-2">
                    {row.active ? null : (
                      <button type="button" aria-label={`Delete ${row.name}`} title="Delete" disabled={pending(row.id)} onClick={() => setDeleting(row)} className={`${btnSecondary} h-12 w-12 !px-0 !text-my-danger`}><Trash2 className={icon} strokeWidth={1.75} aria-hidden="true" /></button>
                    )}
                    <button type="button" aria-label={`${toggleLabel(row)} ${row.name}`} title={toggleLabel(row)} disabled={pending(row.id)} aria-busy={pending(row.id)} onClick={() => void toggle(row)} className={`${row.active ? btnSecondary : btnTonal} h-12 w-12 !px-0`}><BusyIcon busy={pending(row.id)} Icon={Power} /></button>
                  </span>
                </li>
              ))}
              {rows.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No workspaces.</li> : null}
            </ul>
            <div className="hidden md:block">
              <table className="w-full border-collapse">
                <thead className={tableHead}>
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left">Workspace</th>
                    <th scope="col" className="px-4 py-3 text-center">Owner</th>
                    <th scope="col" className="px-4 py-3 text-center">Members</th>
                    <th scope="col" className="px-4 py-3 text-center">Status</th>
                    <th scope="col" className="w-[300px] px-4 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-t border-my-line hover:bg-my-sand">
                      <td className="px-4 py-3 font-semibold">{row.name}</td>
                      <td className="max-w-[260px] truncate px-4 py-3 text-center text-my-ink-mid">{row.owner}</td>
                      <td className="px-4 py-3 text-center text-my-ink-mid">{row.members}</td>
                      <td className="px-4 py-3 text-center text-my-ink-mid">{row.active ? "On" : "Off"}</td>
                      <td className="px-4 py-3">
                        <span className="flex justify-end gap-2 whitespace-nowrap">
                          {row.active ? null : (
                            <button type="button" disabled={pending(row.id)} onClick={() => setDeleting(row)} className={`${btnSecondary} min-h-11 whitespace-nowrap px-4 !text-my-danger`}><Trash2 className={icon} strokeWidth={1.75} aria-hidden="true" />Delete</button>
                          )}
                          <button type="button" disabled={pending(row.id)} aria-busy={pending(row.id)} onClick={() => void toggle(row)} className={`${row.active ? btnSecondary : btnTonal} min-h-11 whitespace-nowrap px-4`}><BusyIcon busy={pending(row.id)} Icon={Power} />{toggleLabel(row)}</button>
                        </span>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 ? <tr><td colSpan={5} className="px-4 py-6 text-my-ink-muted">No workspaces.</td></tr> : null}
                </tbody>
              </table>
            </div>
      </div>
      )}
      {deleting ? <DeleteDialog row={deleting} onClose={() => setDeleting(null)} onDeleted={async () => { await load(); setDeleting(null); }} /> : null}
    </>
  );
}

function DeleteDialog({ row, onClose, onDeleted }: { row: AdminWorkspaceRow; onClose: () => void; onDeleted: () => Promise<void> }) {
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (sending || typed !== row.name) return;
    setSending(true);
    setError("");
    try {
      await request("delete the workspace", `/api/admin/workspaces/${encodeURIComponent(row.id)}`, jsonBody("DELETE", { confirmName: typed }));
      // Still busy until the list shows it is gone.
      await onDeleted();
      showSaved("Deleted");
    } catch (failure) {
      setError((failure as Error).message);
      setSending(false);
    }
  }

  return (
    <Dialog heading={`Delete ${row.name}?`} busy={sending} onClose={onClose} onSubmit={() => void remove()} submit={<SubmitButton danger label="Delete" Icon={Trash2} busy={sending} disabled={typed !== row.name} />}>
      <p className="m-0">This removes its people, teams and members for good. It cannot be undone.</p>
      <label className={label}>Type the workspace name to confirm<input type="text" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} className={field} placeholder={row.name} /></label>
      <Problem text={error} />
    </Dialog>
  );
}
