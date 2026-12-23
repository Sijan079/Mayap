"use client";

import { ArrowLeft, ChevronLeft, ChevronRight, Download, EllipsisVertical, Pencil, Plus, Search, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { avatar, btnGhost, btnPrimary, btnSecondary, card, field, initials } from "@/features/mayap/ui/styles";
import type { PeopleListResult, PersonDetailRecord, PersonListItem, TeamRecord } from "@/features/mayap/people/people-types";
import { pageWindow } from "@/features/mayap/people/people-view";

// Reads people through the workspace API. Create, edit, import and export stay disabled until their routes exist.

const icon = "h-[18px] w-[18px]";
const narrowIcon = "whitespace-nowrap @max-[639px]:w-12 @max-[639px]:px-0";

type Props = { workspaceSlug: string; initial: PeopleListResult; teams: TeamRecord[] };

export default function PeopleScreen({ workspaceSlug, initial, teams }: Props) {
  const [teamId, setTeamId] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<PersonListItem | null>(null);
  const firstRun = useRef(true);
  const everyone = initial.total;

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(initial.pageSize) });
      if (query.trim()) params.set("search", query.trim());
      if (teamId) params.set("teamId", teamId);
      try {
        const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("load failed");
        setResult((await response.json()) as PeopleListResult);
        setFailed(false);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setFailed(true);
      }
    }, query ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [workspaceSlug, query, teamId, page, initial.pageSize]);

  if (open) return <PersonDetail workspaceSlug={workspaceSlug} person={open} onBack={() => setOpen(null)} />;

  const people = result.items;
  const window = pageWindow(result.page, result.pageSize, result.total);
  const hasNext = result.page * result.pageSize < result.total;
  const tabs = [{ id: "", name: "All" }, ...teams.map((team) => ({ id: team.id, name: team.name }))];

  return (
    <main className="@container mx-auto flex max-w-[1080px] flex-col gap-5 px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="m-0 flex shrink-0 items-baseline gap-2 whitespace-nowrap text-[28px] font-bold leading-[34px]">
          People <span className="font-my-sans text-lg font-semibold text-my-ink-muted">{everyone}</span>
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          {/* Icon only when the page area is narrow (sidebar open on a tablet), not only on phones. */}
          <button type="button" disabled aria-label="Import" className={`${btnSecondary} ${narrowIcon} hidden sm:inline-flex`}><Upload className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="@max-[639px]:sr-only">Import</span></button>
          <button type="button" disabled aria-label="Export" className={`${btnSecondary} ${narrowIcon} hidden sm:inline-flex`}><Download className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="@max-[639px]:sr-only">Export</span></button>
          <button type="button" disabled aria-label="Add person" className={`${btnPrimary} ${narrowIcon} hidden sm:inline-flex`}><Plus className={icon} strokeWidth={2} aria-hidden="true" /><span className="@max-[639px]:sr-only">Add person</span></button>
        </div>
      </div>

      <label className="relative block">
        <span className="sr-only">Search people</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search people" className={`${field} pl-11`} />
      </label>

      <div role="tablist" aria-label="Teams" className="-mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {tabs.map((tab) => (
          <button
            key={tab.id || "all"}
            type="button"
            role="tab"
            aria-selected={teamId === tab.id}
            onClick={() => { setTeamId(tab.id); setPage(1); }}
            className={`min-h-11 shrink-0 rounded-full px-4 font-semibold ${teamId === tab.id ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand"}`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {failed ? <p role="alert" className="m-0 text-my-ink-mid">Could not load people.</p> : null}

      {/* Phone: a list entry per person. */}
      <ul className={`${card} m-0 list-none divide-y divide-my-line p-0 sm:hidden`}>
        {people.map((person) => (
          <li key={person.id}>
            <button type="button" onClick={() => setOpen(person)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left">
              <span className={`${avatar} h-10 w-10 text-sm`}>{initials(person.name)}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{person.name}</span>
                <span className="truncate text-sm text-my-ink-muted">{person.team}</span>
              </span>
              <ChevronRight className="h-5 w-5 text-my-ink-muted" aria-hidden="true" />
            </button>
          </li>
        ))}
        {people.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No people.</li> : null}
      </ul>

      {/* Large screens: a table, Name left-aligned, every other column centred. */}
      <div className={`${card} hidden overflow-x-auto sm:block`}>
        <table className="w-full border-collapse">
          <thead className="bg-my-sand text-sm font-semibold text-my-ink-mid">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              <th scope="col" className="px-4 py-3 text-center">Team</th>
              <th scope="col" className="px-4 py-3 text-center">Status</th>
              <th scope="col" className="px-4 py-3 text-center">Added</th>
              <th scope="col" className="w-14 px-2 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} className="border-t border-my-line hover:bg-my-sand">
                <td className="px-4 py-3">
                  <button type="button" onClick={() => setOpen(person)} className="flex min-h-10 items-center gap-3 whitespace-nowrap text-left font-semibold text-my-ink">
                    <span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>
                    {person.name}
                  </button>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-center">{person.team}</td>
                <td className="whitespace-nowrap px-4 py-3 text-center">{person.status}</td>
                <td className="whitespace-nowrap px-4 py-3 text-center text-my-ink-mid">{person.added}</td>
                <td className="px-2 py-3 text-center">
                  <button type="button" disabled aria-label={`Actions for ${person.name}`} className={`${btnGhost} min-h-11 px-2.5 disabled:bg-transparent`}>
                    <EllipsisVertical className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
            {people.length === 0 ? <tr><td colSpan={5} className="px-4 py-6 text-my-ink-muted">No people.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-my-ink-muted">
        <span>{window.from} to {window.to} of {result.total}</span>
        <span className="flex gap-2">
          <button type="button" disabled={result.page <= 1} onClick={() => setPage(result.page - 1)} className={`${btnSecondary} min-h-11 px-3`} aria-label="Previous"><ChevronLeft className="h-5 w-5" aria-hidden="true" /><span className="hidden sm:inline">Previous</span></button>
          <button type="button" disabled={!hasNext} onClick={() => setPage(result.page + 1)} className={`${btnSecondary} min-h-11 px-3`} aria-label="Next"><span className="hidden sm:inline">Next</span><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
        </span>
      </div>

      {/* Phone: the frequent action sits bottom right, above the tab bar. */}
      <button
        type="button"
        disabled
        aria-label="Add person"
        className="fixed bottom-[calc(88px+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-my-brand text-my-on-brand shadow-my-popover disabled:bg-my-brand disabled:opacity-70 sm:hidden"
      >
        <Plus className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
      </button>
    </main>
  );
}

function PersonDetail({ workspaceSlug, person, onBack }: { workspaceSlug: string; person: PersonListItem; onBack: () => void }) {
  const [detail, setDetail] = useState<PersonDetailRecord | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people/${encodeURIComponent(person.id)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("load failed");
        return response.json() as Promise<PersonDetailRecord>;
      })
      .then(setDetail)
      .catch((error: Error) => {
        if (error.name !== "AbortError") setFailed(true);
      });
    return () => controller.abort();
  }, [workspaceSlug, person.id]);

  const details: [string, string][] = [
    ["Team", person.team],
    ["Status", person.status],
    ...(detail?.birthday ? [["Birthday", detail.birthday] as [string, string]] : []),
    ["Added", person.added],
  ];
  return (
    <main className="mx-auto flex max-w-[880px] flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      <button type="button" onClick={onBack} className={`${btnGhost} self-start px-3`}>
        <ArrowLeft className={icon} strokeWidth={1.75} aria-hidden="true" />People
      </button>
      <div className="flex flex-wrap items-center gap-4">
        <span className={`${avatar} h-16 w-16 text-xl`}>{initials(person.name)}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="m-0 text-[28px] font-bold leading-[34px]">{person.name}</h1>
          <span className="text-my-ink-mid">{person.team} · {person.status}</span>
        </div>
        <button type="button" disabled className={btnSecondary}><Pencil className={icon} strokeWidth={1.75} aria-hidden="true" />Edit</button>
      </div>
      {failed ? <p role="alert" className="m-0 text-my-ink-mid">Could not load this person.</p> : null}
      <section className={`${card} p-4 sm:p-6`}>
        <h2 className="m-0 mb-3 text-[22px] font-bold leading-7">Details</h2>
        <dl className="m-0 grid gap-x-6 gap-y-3 sm:grid-cols-[160px_1fr]">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-sm font-semibold text-my-ink-muted sm:text-base sm:font-normal">{label}</dt>
              <dd className="m-0 mb-2 sm:mb-0">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
