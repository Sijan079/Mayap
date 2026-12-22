import { ChevronRight, Plus } from "lucide-react";
import { avatar, btnPrimary, card, initials } from "@/features/mayap/ui/styles";
import { sampleTeams } from "./sample-data";

// UI only: sample teams, no database reads or writes yet.

export default function TeamsScreen() {
  return (
    <main className="mx-auto flex max-w-[1080px] flex-col gap-5 px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="m-0 flex items-baseline gap-2 text-[28px] font-bold leading-[34px]">
          Teams <span className="font-my-sans text-lg font-semibold text-my-ink-muted">{sampleTeams.length}</span>
        </h1>
        <button type="button" disabled className={btnPrimary} aria-label="Add team">
          <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          <span className="hidden sm:inline">Add team</span>
        </button>
      </div>

      <ul className={`${card} m-0 list-none divide-y divide-my-line p-0 sm:hidden`}>
        {sampleTeams.map((team) => (
          <li key={team.name} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-my-marigold font-my-display font-bold text-my-on-marigold">{team.name[0]}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold">{team.name}</span>
              <span className="truncate text-sm text-my-ink-muted">{team.people} people · {team.leader}</span>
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
            {sampleTeams.map((team) => (
              <tr key={team.name} className="border-t border-my-line">
                <td className="px-4 py-3">
                  <span className="flex min-h-10 items-center gap-3 font-semibold">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-my-marigold font-my-display font-bold text-my-on-marigold">{team.name[0]}</span>
                    {team.name}
                  </span>
                </td>
                <td className="px-4 py-3 text-center tabular-nums">{team.people}</td>
                <td className="px-4 py-3">
                  <span className="flex items-center justify-center gap-2">
                    <span className={`${avatar} h-8 w-8 text-xs`}>{initials(team.leader)}</span>
                    {team.leader}
                  </span>
                </td>
              </tr>
            ))}
            <tr className="border-t border-my-line text-my-ink-mid">
              <td className="px-4 py-3">No team</td>
              <td className="px-4 py-3 text-center tabular-nums">8</td>
              <td className="px-4 py-3" />
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
