"use client";

import { Archive, Pencil, Plus, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import FieldEditor, { fieldsUrl } from "@/features/mayap/people/field-editor";
import { FIELD_TYPE_LABELS } from "@/features/mayap/people/person-fields";
import type { PersonFieldRecord } from "@/features/mayap/people/people-types";
import { btnGhost, btnPrimary, btnSecondary, card } from "@/features/mayap/ui/styles";

const icon = "h-[18px] w-[18px]";
const rowButton = `${btnGhost} min-h-11 whitespace-nowrap px-3 max-sm:w-11 max-sm:px-0`;

// The workspace's own person fields. Shown to Owners and Admins only; the routes check that again.
export default function SettingsFields({ workspaceSlug }: { workspaceSlug: string }) {
  const [canManage, setCanManage] = useState(false);
  const [fields, setFields] = useState<PersonFieldRecord[]>([]);
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<PersonFieldRecord | "new" | null>(null);
  const [archiving, setArchiving] = useState<PersonFieldRecord | null>(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${fieldsUrl(workspaceSlug)}${archived ? "?archived=1" : ""}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<{ fields: PersonFieldRecord[]; canManage: boolean }>) : null))
      .then((body) => {
        if (!body) return;
        setFields(body.fields);
        setCanManage(body.canManage);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [workspaceSlug, archived, reload]);

  async function move(target: PersonFieldRecord, step: "archive" | "restore") {
    setArchiving(null);
    setFailed(false);
    const response = await fetch(`${fieldsUrl(workspaceSlug)}/${encodeURIComponent(target.id)}/${step}`, { method: "POST" }).catch(() => null);
    if (!response?.ok) setFailed(true);
    setReload((value) => value + 1);
  }
  const done = () => {
    setEditing(null);
    setReload((value) => value + 1);
  };

  if (!canManage) return null;
  return (
    <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="m-0 text-[22px] font-bold leading-7">Person fields</h2>
        <button type="button" onClick={() => { setArchived(false); setEditing("new"); }} aria-label="Add field" className={`${btnPrimary} max-sm:w-12 max-sm:px-0`}>
          <Plus className={icon} strokeWidth={2} aria-hidden="true" /><span className="max-sm:hidden">Add field</span>
        </button>
      </div>

      <div role="tablist" aria-label="Fields" className="flex gap-1">
        {[false, true].map((value) => (
          <button key={String(value)} type="button" role="tab" aria-selected={archived === value} onClick={() => { setArchived(value); setEditing(null); setFields([]); }} className={`min-h-11 rounded-full px-4 font-semibold ${archived === value ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand"}`}>
            {value ? "Archived" : "Active"}
          </button>
        ))}
      </div>

      {editing === "new" ? <FieldEditor workspaceSlug={workspaceSlug} onCancel={() => setEditing(null)} onSaved={done} /> : null}
      {failed ? <p role="alert" className="m-0 font-semibold text-my-danger">Could not save the change. Try again.</p> : null}

      <ul className="m-0 flex list-none flex-col divide-y divide-my-line p-0">
        {fields.map((item) => (
          <li key={item.id} className="py-2">
            {editing !== "new" && editing?.id === item.id ? (
              <FieldEditor workspaceSlug={workspaceSlug} existing={item} onCancel={() => setEditing(null)} onSaved={done} />
            ) : (
              <div className="flex min-h-12 items-center gap-2">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{item.name}</span>
                  <span className="text-sm text-my-ink-muted">{FIELD_TYPE_LABELS[item.type]}{item.adminOnly ? " · Admins only" : ""}</span>
                </span>
                {archived ? (
                  <button type="button" aria-label={`Restore ${item.name}`} onClick={() => void move(item, "restore")} className={rowButton}><RotateCcw className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="max-sm:hidden">Restore</span></button>
                ) : (
                  <>
                    <button type="button" aria-label={`Edit ${item.name}`} onClick={() => setEditing(item)} className={rowButton}><Pencil className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="max-sm:hidden">Edit</span></button>
                    <button type="button" aria-label={`Archive ${item.name}`} onClick={() => setArchiving(item)} className={rowButton}><Archive className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="max-sm:hidden">Archive</span></button>
                  </>
                )}
              </div>
            )}
          </li>
        ))}
        {fields.length === 0 ? <li className="py-3 text-my-ink-muted">No fields.</li> : null}
      </ul>

      {archiving ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6" onClick={() => setArchiving(null)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="archive-field" onClick={(event) => event.stopPropagation()} className="flex w-full max-w-[440px] flex-col gap-6 rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:p-8 sm:shadow-my-popover">
            <div className="flex flex-col gap-2">
              <h3 id="archive-field" className="m-0 text-[22px] font-bold leading-7">Archive {archiving.name}?</h3>
              <p className="m-0 text-my-ink-mid">Hidden from People. Data is kept.</p>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setArchiving(null)} className={btnSecondary}><X className={icon} strokeWidth={1.75} aria-hidden="true" />Cancel</button>
              <button type="button" onClick={() => void move(archiving, "archive")} className={btnPrimary}><Archive className={icon} strokeWidth={1.75} aria-hidden="true" />Archive</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
