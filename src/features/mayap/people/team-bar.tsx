"use client";

import { CheckCheck, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { btnGhost, field, icon } from "@/features/mayap/ui/styles";
import type { TeamRecord } from "./people-types";

type Props = { workspaceSlug: string; teams: TeamRecord[]; ids: string[]; total: number; onSelectAll: () => void; onClear: () => void; onAdded: (message: string) => void };

// Shown while people are ticked: above the tab bar on a phone, stuck to the bottom of the page otherwise.
export default function TeamBar({ workspaceSlug, teams, ids, total, onSelectAll, onClear, onAdded }: Props) {
  const [teamId, setTeamId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const team = teams.find((item) => item.id === teamId);

  async function add() {
    if (!team) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/teams/${encodeURIComponent(team.id)}/people`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ personIds: ids }),
      });
      const body = (await response.json().catch(() => null)) as { added?: number; error?: string } | null;
      if (!response.ok) throw new Error(body?.error ?? "Could not add them to the team.");
      onAdded(`${body?.added ?? 0} added to ${team.name}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not add them to the team.");
      setSaving(false);
    }
  }

  return (
    <div role="region" aria-label="Selected people" className="fixed inset-x-3 bottom-[calc(80px+env(safe-area-inset-bottom))] z-30 flex flex-col gap-3 rounded-[14px] border border-my-line bg-my-card p-3 shadow-my-popover sm:sticky sm:inset-x-auto sm:bottom-4">
      <div className="flex flex-wrap items-center gap-x-3">
        <span className="font-semibold">{ids.length} selected</span>
        {ids.length < total ? <button type="button" onClick={onSelectAll} className={`${btnGhost} min-h-11 px-3`}><CheckCheck className={icon} strokeWidth={1.75} aria-hidden="true" />Select all {total}</button> : null}
        <button type="button" onClick={onClear} aria-label="Clear selection" title="Clear selection" className={`${btnGhost} ml-auto min-h-11 w-11 !px-0`}><X className={icon} strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <select aria-label="Team" value={teamId} onChange={(event) => setTeamId(event.target.value)} className={`${field} min-w-0 flex-1`}>
          <option value="">{teams.length ? "Choose team" : "No teams yet"}</option>
          {teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <SubmitButton label={team ? `Add ${ids.length} to ${team.name}` : "Add to team"} Icon={UserPlus} busy={saving} disabled={!team} onClick={() => void add()} />
      </div>
      <Problem text={error} />
    </div>
  );
}
