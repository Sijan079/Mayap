"use client";

import { Loader2, Save, X } from "lucide-react";
import { useEffect, useState } from "react";
import { btnGhost, btnPrimary, btnSecondary, field } from "@/features/mayap/ui/styles";
import type { TeamRecord } from "./people-types";

const icon = "h-[18px] w-[18px]";
type Choice = { id: string; name: string };

export default function TeamDialog({ workspaceSlug, team, onClose, onSaved }: { workspaceSlug: string; team?: TeamRecord; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(team?.name ?? "");
  // undefined means the leader was not touched, so a hidden (archived) leader keeps the link.
  const [leader, setLeader] = useState<Choice | null | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState<Choice[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const base = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/teams`;
  const shown = leader === undefined ? (team?.leader ?? "") : (leader?.name ?? "");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${base}?leaders=1`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<{ people: Choice[] }>) : null))
      .then((body) => { if (body) setPeople(body.people); })
      .catch(() => {});
    return () => controller.abort();
  }, [base]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [onClose]);

  const wanted = search.trim().toLowerCase();
  const matches = wanted ? people.filter((person) => person.name.toLowerCase().includes(wanted)).slice(0, 6) : [];

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(team ? `${base}/${encodeURIComponent(team.id)}` : base, {
        method: team ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, ...(leader !== undefined && { leaderId: leader?.id ?? null }) }),
      });
      if (!response.ok) throw new Error(((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? "Could not save the team.");
      onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the team.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="team-title" className="max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:p-8 sm:shadow-my-popover">
        <form onSubmit={(event) => void save(event)} className="flex flex-col gap-6">
          <h2 id="team-title" className="m-0 text-[22px] font-bold leading-7">{team ? "Edit team" : "Add team"}</h2>
          <label className="flex flex-col gap-2 font-semibold">Name<input type="text" required autoFocus maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className={`${field} font-normal`} /></label>
          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-2 font-semibold">Leader
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} placeholder="Search people" className={`${field} font-normal`} />
            </label>
            {matches.map((person) => (
              <button key={person.id} type="button" onClick={() => { setLeader(person); setSearch(""); }} className={`${btnGhost} min-h-11 justify-start px-3`}>{person.name}</button>
            ))}
            {shown ? (
              <span className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-my-brand-tint pl-4 pr-1 font-semibold text-my-brand">
                {shown}
                <button type="button" onClick={() => setLeader(null)} aria-label="Remove leader" title="Remove leader" className="inline-flex h-9 w-9 items-center justify-center rounded-full"><X className={icon} strokeWidth={1.75} aria-hidden="true" /></button>
              </span>
            ) : null}
          </div>
          {error ? <p role="alert" className="m-0 font-semibold text-my-danger">{error}</p> : null}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className={btnSecondary}><X className={icon} strokeWidth={1.75} aria-hidden="true" />Cancel</button>
            <button type="submit" disabled={saving || !name.trim()} className={btnPrimary}>
              {saving ? <Loader2 className={`${icon} animate-spin`} aria-hidden="true" /> : <Save className={icon} strokeWidth={1.75} aria-hidden="true" />}Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
