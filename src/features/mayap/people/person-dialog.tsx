"use client";

import { Loader2, Plus, Save, X } from "lucide-react";
import { useEffect, useState } from "react";
import { btnGhost, btnPrimary, btnSecondary, field } from "@/features/mayap/ui/styles";
import FieldEditor, { fieldsUrl } from "./field-editor";
import type { PersonDetailRecord, PersonFieldRecord, TeamRecord } from "./people-types";

type Form = {
  firstName: string;
  lastName: string;
  status: string;
  phone: string;
  email: string;
  notes: string;
  birthdate: string;
  gender: string;
  baptismStatus: string;
  baptismDate: string;
  ministryIds: string[];
  custom: Record<string, string>;
};

const EMPTY: Form = { firstName: "", lastName: "", status: "REGULAR", phone: "", email: "", notes: "", birthdate: "", gender: "", baptismStatus: "UNKNOWN", baptismDate: "", ministryIds: [], custom: {} };
const STATUSES: [string, string][] = [["VISITOR", "Visitor"], ["REGULAR", "Regular"], ["MEMBER", "Member"], ["INACTIVE", "Inactive"]];
const BAPTISM: [string, string][] = [["UNKNOWN", "Not sure"], ["BAPTIZED", "Baptized"], ["NOT_BAPTIZED", "Not baptized"]];

// Add a person, or edit one when personId is given. The server checks the grant and the workspace again on save.
export default function PersonDialog({ workspaceSlug, teams, personId, onClose, onSaved }: { workspaceSlug: string; teams: TeamRecord[]; personId?: string; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(!personId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<PersonFieldRecord[]>([]);
  const [canAddFields, setCanAddFields] = useState(false);
  const [addingField, setAddingField] = useState(false);
  const base = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(fieldsUrl(workspaceSlug), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("load failed");
        return response.json() as Promise<{ fields: PersonFieldRecord[]; canManage: boolean }>;
      })
      .then((body) => {
        setFields(body.fields);
        setCanAddFields(body.canManage);
      })
      .catch((failure: Error) => {
        if (failure.name !== "AbortError") setError("Could not load the extra fields.");
      });
    return () => controller.abort();
  }, [workspaceSlug]);

  useEffect(() => {
    if (!personId) return;
    const controller = new AbortController();
    fetch(`${base}/${encodeURIComponent(personId)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("load failed");
        return response.json() as Promise<PersonDetailRecord>;
      })
      .then((person) => {
        setForm({
          firstName: person.firstName,
          lastName: person.lastName,
          status: person.statusCode,
          phone: person.phone,
          email: person.email,
          notes: person.notes,
          birthdate: person.birthdate,
          gender: person.gender ?? "",
          baptismStatus: person.baptismStatus,
          baptismDate: person.baptismDate,
          ministryIds: person.teamIds,
          custom: Object.fromEntries(person.fields.map((entry) => [entry.id, entry.value])),
        });
        setLoaded(true);
      })
      .catch((failure: Error) => {
        if (failure.name !== "AbortError") setError("Could not load this person.");
      });
    return () => controller.abort();
  }, [base, personId]);

  const set = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleTeam = (id: string) => setForm((current) => ({ ...current, ministryIds: current.ministryIds.includes(id) ? current.ministryIds.filter((value) => value !== id) : [...current.ministryIds, id] }));

  const setCustom = (id: string, value: string) => setForm((current) => ({ ...current, custom: { ...current.custom, [id]: value } }));

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !loaded) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(personId ? `${base}/${encodeURIComponent(personId)}` : base, {
        method: personId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, baptismDate: form.baptismStatus === "BAPTIZED" ? form.baptismDate : "" }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not save.");
      }
      onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save.");
      setSaving(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="person-title" onClick={(event) => event.stopPropagation()} className="flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-y-auto rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:p-8 sm:shadow-my-popover">
        <h2 id="person-title" className="m-0 mb-6 text-[22px] font-bold leading-7">{personId ? "Edit person" : "Add person"}</h2>
        <form onSubmit={save} className="flex flex-col gap-6">
          {loaded ? (
            <div className="flex flex-col gap-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2 font-semibold">First name<input type="text" required maxLength={80} value={form.firstName} onChange={set("firstName")} className={`${field} font-normal`} autoFocus={!personId} /></label>
                <label className="flex flex-col gap-2 font-semibold">Last name<input type="text" required maxLength={80} value={form.lastName} onChange={set("lastName")} className={`${field} font-normal`} /></label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2 font-semibold">Phone<input type="tel" inputMode="tel" maxLength={32} value={form.phone} onChange={set("phone")} className={`${field} font-normal`} /></label>
                <label className="flex flex-col gap-2 font-semibold">Email<input type="email" maxLength={254} value={form.email} onChange={set("email")} className={`${field} font-normal`} /></label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2 font-semibold">Status
                  <select value={form.status} onChange={set("status")} className={`${field} font-normal`}>{STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                </label>
                <label className="flex flex-col gap-2 font-semibold">Gender
                  <select value={form.gender} onChange={set("gender")} className={`${field} font-normal`}><option value="">Not set</option><option value="FEMALE">Female</option><option value="MALE">Male</option></select>
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2 font-semibold">Birthday<input type="date" min="1900-01-01" max={today} value={form.birthdate} onChange={set("birthdate")} className={`${field} font-normal`} /></label>
                <label className="flex flex-col gap-2 font-semibold">Baptism
                  <select value={form.baptismStatus} onChange={set("baptismStatus")} className={`${field} font-normal`}>{BAPTISM.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                </label>
              </div>
              {form.baptismStatus === "BAPTIZED" ? (
                <label className="flex flex-col gap-2 font-semibold">Baptism date<input type="date" min="1900-01-01" max={today} value={form.baptismDate} onChange={set("baptismDate")} className={`${field} font-normal`} /></label>
              ) : null}
              {teams.length ? (
                <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
                  <legend className="mb-2 p-0 font-semibold">Teams</legend>
                  <div className="flex flex-wrap gap-2">
                    {teams.map((team) => {
                      const on = form.ministryIds.includes(team.id);
                      return (
                        <label key={team.id} className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 font-semibold ${on ? "bg-my-brand-tint text-my-brand" : "border border-my-field-border text-my-ink-mid hover:bg-my-sand"}`}>
                          <input type="checkbox" checked={on} onChange={() => toggleTeam(team.id)} className="sr-only" />
                          {team.name}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}
              {fields.length || canAddFields ? (
                <fieldset className="m-0 flex min-w-0 flex-col gap-4 border-0 border-t border-my-line p-0 pt-4">
                  <legend className="p-0 pr-2 font-semibold text-my-ink-mid">More details</legend>
                  {fields.length ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {fields.map((item) => (
                        <label key={item.id} className="flex min-w-0 flex-col gap-2 font-semibold">
                          {item.name}
                          {item.type === "YES_NO" ? (
                            <select value={form.custom[item.id] ?? ""} onChange={(event) => setCustom(item.id, event.target.value)} className={`${field} font-normal`}>
                              <option value="">Not set</option><option value="yes">Yes</option><option value="no">No</option>
                            </select>
                          ) : (
                            <input type={item.type === "DATE" ? "date" : "text"} inputMode={item.type === "NUMBER" ? "decimal" : undefined} maxLength={2000} value={form.custom[item.id] ?? ""} onChange={(event) => setCustom(item.id, event.target.value)} className={`${field} font-normal`} />
                          )}
                        </label>
                      ))}
                    </div>
                  ) : null}
                  {addingField ? (
                    <FieldEditor workspaceSlug={workspaceSlug} onCancel={() => setAddingField(false)} onSaved={(added) => { setFields((current) => [...current, added]); setAddingField(false); }} />
                  ) : canAddFields ? (
                    <button type="button" onClick={() => setAddingField(true)} className={`${btnGhost} self-start px-3`}><Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />Add field</button>
                  ) : null}
                </fieldset>
              ) : null}
              <label className="flex flex-col gap-2 font-semibold">Notes<textarea rows={3} maxLength={2000} value={form.notes} onChange={set("notes")} className={`${field} py-3 font-normal`} /></label>
            </div>
          ) : error ? null : (
            <div role="status" aria-label="Loading person" className="flex flex-col gap-4">
              {[0, 1, 2].map((n) => <span key={n} className="h-12 rounded-[10px] bg-my-sand motion-safe:animate-pulse" />)}
            </div>
          )}
          {error ? <span role="alert" className="text-sm font-semibold text-my-danger">{error}</span> : null}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className={btnSecondary}><X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />Cancel</button>
            <button type="submit" disabled={saving || !loaded} className={btnPrimary}>
              {saving ? <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" /> : <Save className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />}
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
