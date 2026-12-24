"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { repeatable } from "@/features/mayap/ui/pending";
import { jsonBody, request } from "@/features/mayap/ui/request";
import { btnGhost, field, icon, label as labelStyle } from "@/features/mayap/ui/styles";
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
// The same words for the same answers, whatever order they were given in; an empty extra field counts as not filled.
const fingerprint = (form: Form) => JSON.stringify({ ...form, ministryIds: [...form.ministryIds].sort(), custom: Object.entries(form.custom).filter(([, value]) => value).sort() });
const STATUSES: [string, string][] = [["VISITOR", "Visitor"], ["REGULAR", "Regular"], ["MEMBER", "Member"], ["INACTIVE", "Inactive"]];
const BAPTISM: [string, string][] = [["UNKNOWN", "Not sure"], ["BAPTIZED", "Baptized"], ["NOT_BAPTIZED", "Not baptized"]];

// Add a person, or edit one when personId is given. The server checks the grant and the workspace again on save.
export default function PersonDialog({ workspaceSlug, teams, personId, onClose, onSaved }: { workspaceSlug: string; teams: TeamRecord[]; personId?: string; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [start, setStart] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(!personId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<PersonFieldRecord[]>([]);
  const [canAddFields, setCanAddFields] = useState(false);
  const [addingField, setAddingField] = useState(false);
  const [withId] = useState(repeatable);
  const base = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people`;

  useEffect(() => {
    const controller = new AbortController();
    request("load the extra fields", fieldsUrl(workspaceSlug), { signal: controller.signal })
      .then((response) => response.json() as Promise<{ fields: PersonFieldRecord[]; canManage: boolean }>)
      .then((body) => {
        setFields(body.fields);
        setCanAddFields(body.canManage);
      })
      .catch((failure: Error) => {
        if (failure.name !== "AbortError") setError(failure.message);
      });
    return () => controller.abort();
  }, [workspaceSlug]);

  useEffect(() => {
    if (!personId) return;
    const controller = new AbortController();
    request("load this person", `${base}/${encodeURIComponent(personId)}`, { signal: controller.signal })
      .then((response) => response.json() as Promise<PersonDetailRecord>)
      .then((person) => {
        const current: Form = {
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
        };
        setForm(current);
        setStart(current);
        setLoaded(true);
      })
      .catch((failure: Error) => {
        if (failure.name !== "AbortError") setError(failure.message);
      });
    return () => controller.abort();
  }, [base, personId]);

  const set = (key: keyof Form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleTeam = (id: string) => setForm((current) => ({ ...current, ministryIds: current.ministryIds.includes(id) ? current.ministryIds.filter((value) => value !== id) : [...current.ministryIds, id] }));

  const setCustom = (id: string, value: string) => setForm((current) => ({ ...current, custom: { ...current.custom, [id]: value } }));

  async function save() {
    if (saving || !loaded) return;
    setSaving(true);
    setError("");
    try {
      const body = { ...form, baptismDate: form.baptismStatus === "BAPTIZED" ? form.baptismDate : "" };
      await request("save this person", personId ? `${base}/${encodeURIComponent(personId)}` : base, personId ? jsonBody("PATCH", body) : jsonBody("POST", withId(body)));
      onSaved();
    } catch (failure) {
      setError((failure as Error).message);
      setSaving(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  return (
    <Dialog wide heading={personId ? "Edit person" : "Add person"} busy={saving} dirty={addingField || fingerprint(form) !== fingerprint(start)} onClose={onClose} onSubmit={() => void save()} submit={<SubmitButton label="Save" busy={saving} disabled={!loaded} />}>
      {loaded ? (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelStyle}>First name<input type="text" required maxLength={80} value={form.firstName} onChange={set("firstName")} className={field} /></label>
            <label className={labelStyle}>Last name<input type="text" required maxLength={80} value={form.lastName} onChange={set("lastName")} className={field} /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelStyle}>Phone<input type="tel" inputMode="tel" maxLength={32} value={form.phone} onChange={set("phone")} className={field} /></label>
            <label className={labelStyle}>Email<input type="email" maxLength={254} value={form.email} onChange={set("email")} className={field} /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelStyle}>Status
              <select value={form.status} onChange={set("status")} className={field}>{STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </label>
            <label className={labelStyle}>Gender
              <select value={form.gender} onChange={set("gender")} className={field}><option value="">Not set</option><option value="FEMALE">Female</option><option value="MALE">Male</option></select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelStyle}>Birthday<input type="date" min="1900-01-01" max={today} value={form.birthdate} onChange={set("birthdate")} className={field} /></label>
            <label className={labelStyle}>Baptism
              <select value={form.baptismStatus} onChange={set("baptismStatus")} className={field}>{BAPTISM.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </label>
          </div>
          {form.baptismStatus === "BAPTIZED" ? (
            <label className={labelStyle}>Baptism date<input type="date" min="1900-01-01" max={today} value={form.baptismDate} onChange={set("baptismDate")} className={field} /></label>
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
                    <label key={item.id} className={labelStyle}>
                      {item.name}
                      {item.type === "YES_NO" ? (
                        <select value={form.custom[item.id] ?? ""} onChange={(event) => setCustom(item.id, event.target.value)} className={field}>
                          <option value="">Not set</option><option value="yes">Yes</option><option value="no">No</option>
                        </select>
                      ) : (
                        <input type={item.type === "DATE" ? "date" : "text"} inputMode={item.type === "NUMBER" ? "decimal" : undefined} maxLength={2000} value={form.custom[item.id] ?? ""} onChange={(event) => setCustom(item.id, event.target.value)} className={field} />
                      )}
                    </label>
                  ))}
                </div>
              ) : null}
              {addingField ? (
                <FieldEditor workspaceSlug={workspaceSlug} onCancel={() => setAddingField(false)} onSaved={(added) => { setFields((current) => [...current, added]); setAddingField(false); }} />
              ) : canAddFields ? (
                <button type="button" onClick={() => setAddingField(true)} className={`${btnGhost} self-start px-3`}><Plus className={icon} strokeWidth={2} aria-hidden="true" />Add field</button>
              ) : null}
            </fieldset>
          ) : null}
          <label className={labelStyle}>Notes<textarea rows={3} maxLength={2000} value={form.notes} onChange={set("notes")} className={`${field} py-3`} /></label>
        </div>
      ) : error ? null : (
        <div role="status" aria-label="Loading person" className="flex flex-col gap-4">
          {[0, 1, 2].map((n) => <span key={n} className="h-12 rounded-[10px] bg-my-sand motion-safe:animate-pulse" />)}
        </div>
      )}
      <Problem text={error} />
    </Dialog>
  );
}
