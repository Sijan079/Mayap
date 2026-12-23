"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { btnGhost, field, icon, label } from "@/features/mayap/ui/styles";
import type { TeamRecord } from "./people-types";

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

  const wanted = search.trim().toLowerCase();
  const matches = wanted ? people.filter((person) => person.name.toLowerCase().includes(wanted)).slice(0, 6) : [];

  async function save() {
    if (saving) return;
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
    <Dialog heading={team ? "Edit team" : "Add team"} busy={saving} onClose={onClose} onSubmit={() => void save()} submit={<SubmitButton label="Save" busy={saving} disabled={!name.trim()} />}>
      <label className={label}>Name<input type="text" required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className={field} /></label>
      <div className="flex flex-col gap-2">
        <label className={label}>Leader
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} placeholder="Search people" className={field} />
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
      <Problem text={error} />
    </Dialog>
  );
}
