"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { btnSecondary, field as control, icon, label } from "@/features/mayap/ui/styles";
import { FIELD_TYPES, FIELD_TYPE_LABELS, type FieldType } from "./person-fields";
import type { PersonFieldRecord } from "./people-types";

export const fieldsUrl = (workspaceSlug: string) => `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/fields`;

// Add a field, or rename one. Not a <form>: it also sits inside the person form.
export default function FieldEditor({ workspaceSlug, existing, onCancel, onSaved }: { workspaceSlug: string; existing?: PersonFieldRecord; onCancel: () => void; onSaved: (field: PersonFieldRecord) => void }) {
  const [name, setName] = useState(existing?.name ?? "");
  const [type, setType] = useState<FieldType>(existing?.type ?? "TEXT");
  const [adminOnly, setAdminOnly] = useState(existing?.adminOnly ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(existing ? `${fieldsUrl(workspaceSlug)}/${encodeURIComponent(existing.id)}` : fieldsUrl(workspaceSlug), {
        method: existing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(existing ? { name, adminOnly } : { name, type, adminOnly }),
      });
      const body = (await response.json().catch(() => null)) as (PersonFieldRecord & { error?: string }) | null;
      if (!response.ok || !body) throw new Error(body?.error ?? "Could not save the field.");
      onSaved(body);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the field.");
      setSaving(false);
    }
  }

  return (
    <div role="group" aria-label={existing ? "Edit field" : "Add field"} className="flex flex-col gap-4 rounded-[14px] border border-my-line bg-my-ground p-4">
      <label className={label}>Field name
        <input
          type="text"
          maxLength={40}
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void save();
          }}
          className={control}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Type
          <select value={type} disabled={Boolean(existing)} onChange={(event) => setType(event.target.value as FieldType)} className={control}>
            {FIELD_TYPES.map((value) => <option key={value} value={value}>{FIELD_TYPE_LABELS[value]}</option>)}
          </select>
        </label>
        <label className={label}>Visible to
          <select value={adminOnly ? "admins" : "everyone"} onChange={(event) => setAdminOnly(event.target.value === "admins")} className={control}>
            <option value="everyone">Everyone</option>
            <option value="admins">Admins only</option>
          </select>
        </label>
      </div>
      <Problem text={error} />
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className={btnSecondary}><X className={icon} strokeWidth={1.75} aria-hidden="true" />Cancel</button>
        <SubmitButton label={existing ? "Save" : "Add"} {...(existing ? {} : { Icon: Plus })} busy={saving} disabled={!name.trim()} onClick={() => void save()} />
      </div>
    </div>
  );
}
