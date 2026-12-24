"use client";

import { Archive, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import TeamDialog from "@/features/mayap/people/team-dialog";
import type { TeamRecord, TeamsResult } from "@/features/mayap/people/people-types";
import { ConfirmDialog, FloatingAdd, HeaderButton, Problem, RestoreButton, RowMenu, Tabs } from "@/features/mayap/ui/parts";
import { RowsSkeleton } from "@/features/mayap/ui/page-skeleton";
import { request } from "@/features/mayap/ui/request";
import { showSaved } from "@/features/mayap/ui/saved";
import { usePending } from "@/features/mayap/ui/use-pending";
import { avatar, badge, card, count, initials, page, people, tableHead, title } from "@/features/mayap/ui/styles";

type Props = { workspaceSlug: string; initial: TeamsResult; canEdit: boolean };

export default function TeamsScreen({ workspaceSlug, initial, canEdit }: Props) {
  const router = useRouter();
  const [result, setResult] = useState(initial);
  const [archived, setArchived] = useState<TeamRecord[] | null>(null);
  const [view, setView] = useState<"active" | "archived">("active");
  const [editing, setEditing] = useState<TeamRecord | "new" | null>(null);
  const [archiving, setArchiving] = useState<TeamRecord | null>(null);
  const [problem, setProblem] = useState("");
  const base = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/teams`;
  const { run, pending } = usePending();
  // The archived list is read the first time it is opened. Until then it is unknown, not empty.
  const unread = view === "archived" && archived === null;
  const teams = view === "active" ? result.teams : (archived ?? []);

  async function load(next: "active" | "archived") {
    setView(next);
    setProblem("");
    try {
      const body = (await (await request("load the teams", next === "archived" ? `${base}?archived=1` : base)).json()) as TeamsResult;
      if (next === "archived") setArchived(body.teams);
      else setResult(body);
    } catch (failure) {
      setProblem((failure as Error).message);
    }
  }
  // Other screens list teams too, so they are told to read them again.
  async function changed() {
    setEditing(null);
    await load(view);
    router.refresh();
  }
  async function move(team: TeamRecord, step: "archive" | "restore") {
    await request(`${step} the team`, `${base}/${encodeURIComponent(team.id)}/${step}`, { method: "POST" });
    // Still busy until the list shows it.
    await load(view);
    setArchiving(null);
    showSaved(step === "archive" ? "Archived" : "Restored");
    router.refresh();
  }
  const restore = (team: TeamRecord) => run(team.id, () => move(team, "restore").catch(async (failure: Error) => { await load(view); setProblem(failure.message); }));

  const actions = (team: TeamRecord) =>
    !canEdit ? null
    : view === "archived" ? <RestoreButton name={team.name} busy={pending(team.id)} onClick={() => void restore(team)} />
    : <RowMenu name={team.name} actions={[{ label: "Edit", Icon: Pencil, run: () => setEditing(team) }, { label: "Archive", Icon: Archive, run: () => setArchiving(team) }]} />;
  const none = view === "active" ? "No teams." : "No archived teams.";

  return (
    <main className={`${page} pb-24 sm:pb-8`}>
      <div className="flex items-center justify-between gap-3">
        <h1 className={`${title} flex items-baseline gap-2`}>Teams <span className={count}>{result.teams.length}</span></h1>
        {canEdit ? <HeaderButton primary phone={false} label="Add team" Icon={Plus} onClick={() => setEditing("new")} /> : null}
      </div>

      {canEdit ? <Tabs label="Teams" items={[{ id: "active", name: "Active" }, { id: "archived", name: "Archived" }]} value={view} onChange={(next) => void load(next)} /> : null}
      <Problem text={problem} />

      {unread ? (problem ? null : <RowsSkeleton label="Loading teams" />) : <>
      <ul className={`${card} m-0 list-none divide-y divide-my-line overflow-hidden p-0 @min-[640px]:hidden`}>
        {teams.map((team) => (
          <li key={team.id} className="flex min-h-16 items-center gap-3 py-3 pl-4 pr-2">
            <span className={`${badge} h-10 w-10`}>{team.name[0]}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{team.name}</span>
              <span className="truncate text-sm text-my-ink-muted">{people(team.people)}{team.leader ? ` · ${team.leader}` : ""}</span>
            </span>
            {actions(team)}
          </li>
        ))}
        {teams.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">{none}</li> : null}
        {view === "active" ? <li className="flex justify-between px-4 py-3 text-my-ink-mid"><span>No team</span><span>{people(result.noTeam)}</span></li> : null}
      </ul>

      <div className={`${card} relative hidden overflow-x-auto @min-[640px]:block`}>
        <table className="w-full border-collapse">
          <thead className={tableHead}>
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              <th scope="col" className="px-4 py-3 text-center">People</th>
              <th scope="col" className="px-4 py-3 text-center">Leader</th>
              <th scope="col" className="w-14 px-2 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.id} className="border-t border-my-line hover:bg-my-sand">
                <td className="px-4 py-3"><span className="flex min-h-10 items-center gap-3 font-semibold"><span className={`${badge} h-9 w-9`}>{team.name[0]}</span>{team.name}</span></td>
                <td className="px-4 py-3 text-center tabular-nums">{team.people}</td>
                <td className="px-4 py-3">
                  {team.leader ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className={`${avatar} h-8 w-8 text-xs @max-[759px]:hidden`}>{initials(team.leader)}</span>
                      {team.leader}
                    </span>
                  ) : null}
                </td>
                <td className="px-2 py-3 text-center">{actions(team)}</td>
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
      </>}

      {editing ? <TeamDialog workspaceSlug={workspaceSlug} team={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => { showSaved(); void changed(); }} /> : null}
      {archiving ? (
        <ConfirmDialog heading={`Archive ${archiving.name}?`} label="Archive" Icon={Archive} onConfirm={() => move(archiving, "archive")} onClose={() => setArchiving(null)}>
          <p className="m-0 text-my-ink-mid">People stay. Restoring brings them back to this team.</p>
        </ConfirmDialog>
      ) : null}
      {canEdit ? <FloatingAdd label="Add team" onClick={() => setEditing("new")} /> : null}
    </main>
  );
}
