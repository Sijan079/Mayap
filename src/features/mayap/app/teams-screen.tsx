"use client";

import { Archive, Pencil, Plus, RotateCcw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import TeamDialog from "@/features/mayap/people/team-dialog";
import type { TeamRecord, TeamsResult } from "@/features/mayap/people/people-types";
import { avatar, btnGhost, btnPrimary, btnSecondary, card, initials } from "@/features/mayap/ui/styles";

const icon = "h-[18px] w-[18px]";
const rowButton = `${btnGhost} min-h-11 whitespace-nowrap px-3 @max-[759px]:w-11 @max-[759px]:px-0`;
const rowLabel = "@max-[759px]:sr-only";

type Props = { workspaceSlug: string; initial: TeamsResult; canEdit: boolean };

export default function TeamsScreen({ workspaceSlug, initial, canEdit }: Props) {
  const router = useRouter();
  const [result, setResult] = useState(initial);
  const [archived, setArchived] = useState<TeamRecord[] | null>(null);
  const [view, setView] = useState<"active" | "archived">("active");
  const [editing, setEditing] = useState<TeamRecord | "new" | null>(null);
  const [archiving, setArchiving] = useState<TeamRecord | null>(null);
  const [failed, setFailed] = useState(false);
  const base = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/teams`;
  const teams = view === "active" ? result.teams : (archived ?? []);

  async function load(next: "active" | "archived") {
    setView(next);
    setFailed(false);
    const response = await fetch(next === "archived" ? `${base}?archived=1` : base).catch(() => null);
    if (!response?.ok) return setFailed(true);
    const body = (await response.json()) as TeamsResult;
    if (next === "archived") setArchived(body.teams);
    else setResult(body);
  }
  // Other screens list teams too, so they are told to read them again.
  async function changed() {
    setEditing(null);
    await load(view);
    router.refresh();
  }
  async function move(team: TeamRecord, step: "archive" | "restore") {
    setArchiving(null);
    const response = await fetch(`${base}/${encodeURIComponent(team.id)}/${step}`, { method: "POST" }).catch(() => null);
    await changed();
    if (!response?.ok) setFailed(true);
  }

  const actions = (team: TeamRecord) => {
    if (!canEdit) return null;
    return view === "archived" ? (
      <button type="button" aria-label={`Restore ${team.name}`} title="Restore" onClick={() => void move(team, "restore")} className={rowButton}><RotateCcw className={icon} strokeWidth={1.75} aria-hidden="true" /><span className={rowLabel}>Restore</span></button>
    ) : (
      <span className="inline-flex shrink-0">
        <button type="button" aria-label={`Edit ${team.name}`} title="Edit" onClick={() => setEditing(team)} className={rowButton}><Pencil className={icon} strokeWidth={1.75} aria-hidden="true" /><span className={rowLabel}>Edit</span></button>
        <button type="button" aria-label={`Archive ${team.name}`} title="Archive" onClick={() => setArchiving(team)} className={rowButton}><Archive className={icon} strokeWidth={1.75} aria-hidden="true" /><span className={rowLabel}>Archive</span></button>
      </span>
    );
  };
  const badge = (team: TeamRecord, size: string) => <span className={`inline-flex ${size} shrink-0 items-center justify-center rounded-[10px] bg-my-marigold font-my-display font-bold text-my-on-marigold`}>{team.name[0]}</span>;
  const none = view === "active" ? "No teams yet." : "No archived teams.";

  return (
    <main className="@container mx-auto flex max-w-[1080px] flex-col gap-5 px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="m-0 flex shrink-0 items-baseline gap-2 whitespace-nowrap text-[28px] font-bold leading-[34px]">
          Teams <span className="font-my-sans text-lg font-semibold text-my-ink-muted">{result.teams.length}</span>
        </h1>
        {canEdit ? (
          <button type="button" onClick={() => setEditing("new")} className={`${btnPrimary} shrink-0 whitespace-nowrap max-sm:w-12 max-sm:px-0`} aria-label="Add team">
            <Plus className={icon} strokeWidth={2} aria-hidden="true" />
            <span className="max-sm:hidden">Add team</span>
          </button>
        ) : null}
      </div>

      {canEdit ? (
        <div role="tablist" aria-label="Teams" className="flex gap-1">
          {(["active", "archived"] as const).map((value) => (
            <button key={value} type="button" role="tab" aria-selected={view === value} onClick={() => void load(value)} className={`min-h-11 rounded-full px-4 font-semibold ${view === value ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand"}`}>
              {value === "active" ? "Active" : "Archived"}
            </button>
          ))}
        </div>
      ) : null}
      {failed ? <p role="alert" className="m-0 font-semibold text-my-danger">Something went wrong. Try again.</p> : null}

      <ul className={`${card} m-0 list-none divide-y divide-my-line p-0 @min-[640px]:hidden`}>
        {teams.map((team) => (
          <li key={team.id} className="flex min-h-16 items-center gap-3 py-3 pl-4 pr-2">
            {badge(team, "h-10 w-10")}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{team.name}</span>
              <span className="truncate text-sm text-my-ink-muted">{team.people} people{team.leader ? ` · ${team.leader}` : ""}</span>
            </span>
            {actions(team)}
          </li>
        ))}
        {teams.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">{none}</li> : null}
        {view === "active" ? <li className="flex justify-between px-4 py-3 text-my-ink-mid"><span>No team</span><span>{result.noTeam} people</span></li> : null}
      </ul>

      <div className={`${card} relative hidden overflow-x-auto @min-[640px]:block`}>
        <table className="w-full border-collapse">
          <thead className="bg-my-sand text-sm font-semibold text-my-ink-mid">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              <th scope="col" className="px-4 py-3 text-center">People</th>
              <th scope="col" className="px-4 py-3 text-center">Leader</th>
              <th scope="col" className="w-14 px-2 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.id} className="border-t border-my-line">
                <td className="px-4 py-3"><span className="flex min-h-10 items-center gap-3 font-semibold">{badge(team, "h-9 w-9")}{team.name}</span></td>
                <td className="px-4 py-3 text-center tabular-nums">{team.people}</td>
                <td className="px-4 py-3">
                  {team.leader ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className={`${avatar} h-8 w-8 text-xs @max-[759px]:hidden`}>{initials(team.leader)}</span>
                      {team.leader}
                    </span>
                  ) : null}
                </td>
                <td className="px-2 py-3 text-right">{actions(team)}</td>
              </tr>
            ))}
            {teams.length === 0 ? <tr><td colSpan={4} className="px-4 py-6 text-my-ink-muted">{none}</td></tr> : null}
            {view === "active" ? (
              <tr className="border-t border-my-line text-my-ink-mid">
                <td className="px-4 py-3">No team</td>
                <td className="px-4 py-3 text-center tabular-nums">{result.noTeam}</td>
                <td colSpan={2} />
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {editing ? <TeamDialog workspaceSlug={workspaceSlug} team={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => void changed()} /> : null}
      {archiving ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6" onClick={() => setArchiving(null)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="archive-team" onClick={(event) => event.stopPropagation()} className="flex w-full max-w-[440px] flex-col gap-6 rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:p-8 sm:shadow-my-popover">
            <div className="flex flex-col gap-2">
              <h2 id="archive-team" className="m-0 text-[22px] font-bold leading-7">Archive {archiving.name}?</h2>
              <p className="m-0 text-my-ink-mid">People stay. Restoring brings them back to this team.</p>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setArchiving(null)} className={btnSecondary}><X className={icon} strokeWidth={1.75} aria-hidden="true" />Cancel</button>
              <button type="button" onClick={() => void move(archiving, "archive")} className={btnPrimary}><Archive className={icon} strokeWidth={1.75} aria-hidden="true" />Archive</button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
