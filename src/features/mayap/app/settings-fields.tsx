"use client";

import { Archive, Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import FieldEditor, { fieldsUrl } from "@/features/mayap/people/field-editor";
import { FIELD_TYPE_LABELS } from "@/features/mayap/people/person-fields";
import type { PersonFieldRecord } from "@/features/mayap/people/people-types";
import { ConfirmDialog, HeaderButton, Problem, RestoreButton, RowMenu, Tabs } from "@/features/mayap/ui/parts";
import { RowsSkeleton } from "@/features/mayap/ui/page-skeleton";
import { request } from "@/features/mayap/ui/request";
import { showSaved } from "@/features/mayap/ui/saved";
import { usePending } from "@/features/mayap/ui/use-pending";
import { card, heading } from "@/features/mayap/ui/styles";

// The workspace's own person fields. Shown to Owners and Admins only; the routes check that again.
export default function SettingsFields({ workspaceSlug }: { workspaceSlug: string }) {
  const [canManage, setCanManage] = useState(false);
  // null while a list is loading: unknown, not empty.
  const [fields, setFields] = useState<PersonFieldRecord[] | null>(null);
  const { run, pending } = usePending();
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<PersonFieldRecord | "new" | null>(null);
  const [archiving, setArchiving] = useState<PersonFieldRecord | null>(null);
  const [problem, setProblem] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    request("load the fields", `${fieldsUrl(workspaceSlug)}${archived ? "?archived=1" : ""}`, { signal: controller.signal })
      .then((response) => response.json() as Promise<{ fields: PersonFieldRecord[]; canManage: boolean }>)
      .then((body) => {
        setFields(body.fields);
        setCanManage(body.canManage);
      })
      .catch((failure: Error) => { if (failure.name !== "AbortError") setProblem(failure.message); });
    return () => controller.abort();
  }, [workspaceSlug, archived, reload]);

  async function move(target: PersonFieldRecord, step: "archive" | "restore") {
    setProblem("");
    await request(`${step} the field`, `${fieldsUrl(workspaceSlug)}/${encodeURIComponent(target.id)}/${step}`, { method: "POST" });
    // Off this list at once, so it cannot be pressed again.
    setFields((now) => now && now.filter((item) => item.id !== target.id));
    setArchiving(null);
    showSaved(step === "archive" ? "Archived" : "Restored");
  }
  const restore = (item: PersonFieldRecord) => run(item.id, () => move(item, "restore").catch((failure: Error) => { setProblem(failure.message); setReload((value) => value + 1); }));
  const done = () => {
    showSaved();
    setProblem("");
    setEditing(null);
    setReload((value) => value + 1);
  };

  if (!canManage) return null;
  return (
    <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={heading}>Person fields</h2>
        <HeaderButton label="Add field" Icon={Plus} onClick={() => { if (archived) setFields(null); setArchived(false); setEditing("new"); }} />
      </div>

      <Tabs label="Fields" items={[{ id: "active", name: "Active" }, { id: "archived", name: "Archived" }]} value={archived ? "archived" : "active"} onChange={(id) => { if ((id === "archived") === archived) return; setArchived(id === "archived"); setEditing(null); setProblem(""); setFields(null); }} />

      {editing === "new" ? <FieldEditor workspaceSlug={workspaceSlug} onCancel={() => setEditing(null)} onSaved={done} /> : null}
      <Problem text={problem} />

      {fields === null ? (problem ? null : <RowsSkeleton label="Loading fields" rows={2} />) : (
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
                {archived
                  ? <RestoreButton name={item.name} busy={pending(item.id)} onClick={() => void restore(item)} />
                  : <RowMenu name={item.name} actions={[{ label: "Edit", Icon: Pencil, run: () => setEditing(item) }, { label: "Archive", Icon: Archive, run: () => setArchiving(item) }]} />}
              </div>
            )}
          </li>
        ))}
        {fields.length === 0 ? <li className="py-3 text-my-ink-muted">No fields.</li> : null}
      </ul>
      )}

      {archiving ? (
        <ConfirmDialog heading={`Archive ${archiving.name}?`} label="Archive" Icon={Archive} onConfirm={() => move(archiving, "archive")} onClose={() => setArchiving(null)}>
          <p className="m-0 text-my-ink-mid">Hidden from People. Data is kept.</p>
        </ConfirmDialog>
      ) : null}
    </section>
  );
}
