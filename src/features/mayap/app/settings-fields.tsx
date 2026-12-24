"use client";

import { Archive, Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import FieldEditor, { fieldsUrl } from "@/features/mayap/people/field-editor";
import { FIELD_TYPE_LABELS } from "@/features/mayap/people/person-fields";
import type { PersonFieldRecord } from "@/features/mayap/people/people-types";
import { Dialog, HeaderButton, Problem, RestoreButton, RowMenu, SubmitButton, Tabs } from "@/features/mayap/ui/parts";
import { request } from "@/features/mayap/ui/request";
import { showSaved } from "@/features/mayap/ui/saved";
import { card, heading } from "@/features/mayap/ui/styles";

// The workspace's own person fields. Shown to Owners and Admins only; the routes check that again.
export default function SettingsFields({ workspaceSlug }: { workspaceSlug: string }) {
  const [canManage, setCanManage] = useState(false);
  const [fields, setFields] = useState<PersonFieldRecord[]>([]);
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<PersonFieldRecord | "new" | null>(null);
  const [archiving, setArchiving] = useState<PersonFieldRecord | null>(null);
  const [problem, setProblem] = useState("");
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
    setProblem("");
    try {
      await request(`${step} the field`, `${fieldsUrl(workspaceSlug)}/${encodeURIComponent(target.id)}/${step}`, { method: "POST" });
      showSaved(step === "archive" ? "Archived" : "Restored");
    } catch (failure) {
      setProblem((failure as Error).message);
    }
    setReload((value) => value + 1);
  }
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
        <HeaderButton label="Add field" Icon={Plus} onClick={() => { setArchived(false); setEditing("new"); }} />
      </div>

      <Tabs label="Fields" items={[{ id: "active", name: "Active" }, { id: "archived", name: "Archived" }]} value={archived ? "archived" : "active"} onChange={(id) => { setArchived(id === "archived"); setEditing(null); setFields([]); }} />

      {editing === "new" ? <FieldEditor workspaceSlug={workspaceSlug} onCancel={() => setEditing(null)} onSaved={done} /> : null}
      <Problem text={problem} />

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
                  ? <RestoreButton name={item.name} onClick={() => void move(item, "restore")} />
                  : <RowMenu name={item.name} actions={[{ label: "Edit", Icon: Pencil, run: () => setEditing(item) }, { label: "Archive", Icon: Archive, run: () => setArchiving(item) }]} />}
              </div>
            )}
          </li>
        ))}
        {fields.length === 0 ? <li className="py-3 text-my-ink-muted">No fields.</li> : null}
      </ul>

      {archiving ? (
        <Dialog heading={`Archive ${archiving.name}?`} onClose={() => setArchiving(null)} onSubmit={() => void move(archiving, "archive")} submit={<SubmitButton label="Archive" Icon={Archive} />}>
          <p className="m-0 text-my-ink-mid">Hidden from People. Data is kept.</p>
        </Dialog>
      ) : null}
    </section>
  );
}
