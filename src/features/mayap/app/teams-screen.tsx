import { ChevronRight, Plus } from "lucide-react";
import { avatar, btnPrimary, card, initials } from "@/features/mayap/ui/styles";
import type { TeamsResult } from "@/features/mayap/people/people-types";

// Reads teams from the database. Add team stays disabled until its route exists.

export default function TeamsScreen({ result }: { result: TeamsResult }) {
  const teams = result.teams;
  return (
    <main className="@container mx-auto flex max-w-[1080px] flex-col gap-5 px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="m-0 flex shrink-0 items-baseline gap-2 whitespace-nowrap text-[28px] font-bold leading-[34px]">
          Teams <span className="font-my-sans text-lg font-semibold text-my-ink-muted">{teams.length}</span>
        </h1>
        <button type="button" disabled className={`${btnPrimary} shrink-0 whitespace-nowrap @max-[639px]:w-12 @max-[639px]:px-0`} aria-label="Add team">
          <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          <span className="@max-[639px]:sr-only">Add team</span>
        </button>
      </div>

      <ul className={`${card} m-0 list-none divide-y divide-my-line p-0 sm:hidden`}>
        {teams.map((team) => (
          <li key={team.id} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-my-marigold font-my-display font-bold text-my-on-marigold">{team.name[0]}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{team.name}</span>
              <span className="truncate text-sm text-my-ink-muted">{team.people} people{team.leader ? ` · ${team.leader}` : ""}</span>
            </span>
            <ChevronRight className="h-5 w-5 text-my-ink-muted" aria-hidden="true" />
          </li>
        ))}
      </ul>

      <div className={`${card} hidden overflow-x-auto sm:block`}>
        <table className="w-full border-collapse">
          <thead className="bg-my-sand text-sm font-semibold text-my-ink-mid">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              <th scope="col" className="px-4 py-3 text-center">People</th>
              <th scope="col" className="px-4 py-3 text-center">Leader</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => (
              <tr key={team.id} className="border-t border-my-line">
                <td className="px-4 py-3">
                  <span className="flex min-h-10 items-center gap-3 font-semibold">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-my-marigold font-my-display font-bold text-my-on-marigold">{team.name[0]}</span>
                    {team.name}
                  </span>
                </td>
                <td className="px-4 py-3 text-center tabular-nums">{team.people}</td>
                <td className="px-4 py-3">
                  {team.leader ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className={`${avatar} h-8 w-8 text-xs`}>{initials(team.leader)}</span>
                      {team.leader}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
            <tr className="border-t border-my-line text-my-ink-mid">
              <td className="px-4 py-3">No team</td>
              <td className="px-4 py-3 text-center tabular-nums">{result.noTeam}</td>
              <td className="px-4 py-3" />
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
