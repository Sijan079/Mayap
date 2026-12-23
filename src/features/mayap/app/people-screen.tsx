"use client";

import { Archive, ArrowLeft, ChevronLeft, ChevronRight, Download, EllipsisVertical, Pencil, Plus, RotateCcw, Search, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { avatar, btnGhost, btnPrimary, btnSecondary, card, field, initials } from "@/features/mayap/ui/styles";
import type { PeopleListResult, PersonDetailRecord, PersonListItem, TeamRecord } from "@/features/mayap/people/people-types";
import { pageWindow } from "@/features/mayap/people/people-view";
import PersonDialog from "@/features/mayap/people/person-dialog";

// People through the workspace API: add, edit, archive and restore. Import and export stay disabled until their routes exist.

const icon = "h-[18px] w-[18px]";
const ARCHIVED_TAB = "__archived";
const narrowIcon = "whitespace-nowrap @max-[639px]:w-12 @max-[639px]:px-0";

type Props = { workspaceSlug: string; initial: PeopleListResult; teams: TeamRecord[] };

export default function PeopleScreen({ workspaceSlug, initial, teams }: Props) {
  const [teamId, setTeamId] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<PersonListItem | null>(null);
  const [dialog, setDialog] = useState<{ id?: string } | null>(null);
  const [menu, setMenu] = useState<{ id: string; top: number; right: number } | null>(null);
  const [reload, setReload] = useState(0);
  const [everyone, setEveryone] = useState(initial.total);
  const [actionFailed, setActionFailed] = useState(false);
  const firstRun = useRef(true);
  const archivedView = teamId === ARCHIVED_TAB;
  const canCreate = result.canCreate === true;
  const canEdit = result.canEdit === true;

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(initial.pageSize) });
      if (query.trim()) params.set("search", query.trim());
      if (archivedView) params.set("archived", "1");
      else if (teamId) params.set("teamId", teamId);
      try {
        const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("load failed");
        const next = (await response.json()) as PeopleListResult;
        setResult(next);
        if (!query.trim() && !teamId) setEveryone(next.total);
        setFailed(false);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setFailed(true);
      }
    }, query ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [workspaceSlug, query, teamId, archivedView, page, initial.pageSize, reload]);

  // The menu is placed on the screen, not in the table, so it closes when the page moves under it.
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    globalThis.addEventListener("scroll", close, true);
    globalThis.addEventListener("resize", close);
    globalThis.addEventListener("keydown", onKey);
    return () => {
      globalThis.removeEventListener("scroll", close, true);
      globalThis.removeEventListener("resize", close);
      globalThis.removeEventListener("keydown", onKey);
    };
  }, [menu]);
  function toggleMenu(id: string, button: HTMLElement) {
    const box = button.getBoundingClientRect();
    const height = 116;
    const top = box.bottom + height > globalThis.innerHeight ? box.top - height : box.bottom;
    setMenu(menu?.id === id ? null : { id, top, right: document.documentElement.clientWidth - box.right });
  }

  const base = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people`;
  async function archive(id: string, archived: boolean) {
    setMenu(null);
    setActionFailed(false);
    try {
      const response = await fetch(`${base}/${encodeURIComponent(id)}/${archived ? "archive" : "restore"}`, { method: "POST" });
      if (!response.ok) throw new Error("save failed");
      setOpen(null);
      setReload((value) => value + 1);
    } catch {
      setActionFailed(true);
    }
  }
  const saved = () => {
    setDialog(null);
    setOpen(null);
    setReload((value) => value + 1);
  };
  const dialogEl = dialog ? <PersonDialog workspaceSlug={workspaceSlug} teams={teams} personId={dialog.id} onClose={() => setDialog(null)} onSaved={saved} /> : null;

  if (open) {
    return (
      <>
        <PersonDetail workspaceSlug={workspaceSlug} person={open} canEdit={canEdit} onBack={() => setOpen(null)} onEdit={() => setDialog({ id: open.id })} onArchive={() => void archive(open.id, true)} reload={reload} />
        {dialogEl}
      </>
    );
  }

  const people = result.items;
  const window = pageWindow(result.page, result.pageSize, result.total);
  const hasNext = result.page * result.pageSize < result.total;
  const tabs = [{ id: "", name: "All" }, ...teams.map((team) => ({ id: team.id, name: team.name })), ...(canEdit ? [{ id: ARCHIVED_TAB, name: "Archived" }] : [])];

  return (
    <>
    <main className="@container mx-auto flex max-w-[1080px] flex-col gap-5 px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="m-0 flex shrink-0 items-baseline gap-2 whitespace-nowrap text-[28px] font-bold leading-[34px]">
          People <span className="font-my-sans text-lg font-semibold text-my-ink-muted">{everyone}</span>
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          {/* Icon only when the page area is narrow (sidebar open on a tablet), not only on phones. */}
          <button type="button" disabled aria-label="Import" className={`${btnSecondary} ${narrowIcon} hidden sm:inline-flex`}><Upload className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="@max-[639px]:sr-only">Import</span></button>
          <button type="button" disabled aria-label="Export" className={`${btnSecondary} ${narrowIcon} hidden sm:inline-flex`}><Download className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="@max-[639px]:sr-only">Export</span></button>
          {canCreate ? <button type="button" onClick={() => setDialog({})} aria-label="Add person" className={`${btnPrimary} ${narrowIcon} hidden sm:inline-flex`}><Plus className={icon} strokeWidth={2} aria-hidden="true" /><span className="@max-[639px]:sr-only">Add person</span></button> : null}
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
      {actionFailed ? <p role="alert" className="m-0 font-semibold text-my-danger">Could not save the change. Try again.</p> : null}

      {/* Phone: a list entry per person. */}
      <ul className={`${card} m-0 list-none divide-y divide-my-line p-0 sm:hidden`}>
        {people.map((person) => (
          <li key={person.id}>
            {archivedView ? (
              <div className="flex min-h-16 items-center gap-3 px-4 py-3">
                <span className={`${avatar} h-10 w-10 text-sm`}>{initials(person.name)}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{person.name}</span>
                <button type="button" aria-label={`Restore ${person.name}`} title="Restore" onClick={() => void archive(person.id, false)} className={`${btnSecondary} h-12 w-12 !px-0`}><RotateCcw className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
              </div>
            ) : (
              <button type="button" onClick={() => setOpen(person)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left">
                <span className={`${avatar} h-10 w-10 text-sm`}>{initials(person.name)}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{person.name}</span>
                  <span className="truncate text-sm text-my-ink-muted">{person.team}</span>
                </span>
                <ChevronRight className="h-5 w-5 text-my-ink-muted" aria-hidden="true" />
              </button>
            )}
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
                  {archivedView ? (
                    <span className="flex min-h-10 items-center gap-3 whitespace-nowrap font-semibold text-my-ink"><span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>{person.name}</span>
                  ) : (
                    <button type="button" onClick={() => setOpen(person)} className="flex min-h-10 items-center gap-3 whitespace-nowrap text-left font-semibold text-my-ink">
                      <span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>
                      {person.name}
                    </button>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-center">{person.team}</td>
                <td className="whitespace-nowrap px-4 py-3 text-center">{person.status}</td>
                <td className="whitespace-nowrap px-4 py-3 text-center text-my-ink-mid">{person.added}</td>
                <td className="px-2 py-3 text-center">
                  {canEdit ? (
                    archivedView ? (
                      <button type="button" aria-label={`Restore ${person.name}`} title="Restore" onClick={() => void archive(person.id, false)} className={`${btnGhost} min-h-11 px-2.5`}><RotateCcw className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
                    ) : (
                      <button type="button" aria-haspopup="menu" aria-expanded={menu?.id === person.id} aria-label={`Actions for ${person.name}`} onClick={(event) => toggleMenu(person.id, event.currentTarget)} className={`${btnGhost} min-h-11 px-2.5`}>
                          <EllipsisVertical className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                    )
                  ) : null}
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
      {canCreate ? (
        <button
          type="button"
          onClick={() => setDialog({})}
          aria-label="Add person"
          className="fixed bottom-[calc(88px+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-my-brand text-my-on-brand shadow-my-popover sm:hidden"
        >
          <Plus className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}
      {dialogEl}
    </main>
    {menu ? (
      <div role="menu" style={{ top: menu.top, right: menu.right }} className="fixed z-40 flex w-44 flex-col gap-1 rounded-[14px] border border-my-line bg-my-card p-2 text-left shadow-my-popover">
        <button type="button" role="menuitem" onClick={() => { setMenu(null); setDialog({ id: menu.id }); }} className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-semibold text-my-ink hover:bg-my-sand"><Pencil className={icon} strokeWidth={1.75} aria-hidden="true" />Edit</button>
        <button type="button" role="menuitem" onClick={() => void archive(menu.id, true)} className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-semibold text-my-ink hover:bg-my-sand"><Archive className={icon} strokeWidth={1.75} aria-hidden="true" />Archive</button>
      </div>
    ) : null}
    </>
  );
}

function PersonDetail({ workspaceSlug, person, canEdit, onBack, onEdit, onArchive, reload }: { workspaceSlug: string; person: PersonListItem; canEdit: boolean; onBack: () => void; onEdit: () => void; onArchive: () => void; reload: number }) {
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
  }, [workspaceSlug, person.id, reload]);

  const details: [string, string][] = [
    ["Team", person.team],
    ["Status", person.status],
    ...(detail?.phone ? [["Phone", detail.phone] as [string, string]] : []),
    ...(detail?.email ? [["Email", detail.email] as [string, string]] : []),
    ...(detail?.birthday ? [["Birthday", detail.birthday] as [string, string]] : []),
    ["Added", person.added],
    ...(detail?.notes ? [["Notes", detail.notes] as [string, string]] : []),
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
        {canEdit ? (
          <span className="flex gap-2">
            <button type="button" onClick={onArchive} className={btnSecondary}><Archive className={icon} strokeWidth={1.75} aria-hidden="true" />Archive</button>
            <button type="button" onClick={onEdit} className={btnPrimary}><Pencil className={icon} strokeWidth={1.75} aria-hidden="true" />Edit</button>
          </span>
        ) : null}
      </div>
      {failed ? <p role="alert" className="m-0 text-my-ink-mid">Could not load this person.</p> : null}
      <section className={`${card} p-4 sm:p-6`}>
        <h2 className="m-0 mb-3 text-[22px] font-bold leading-7">Details</h2>
        <dl className="m-0 grid gap-x-6 gap-y-3 sm:grid-cols-[160px_1fr]">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-sm font-semibold text-my-ink-muted sm:text-base sm:font-normal">{label}</dt>
              <dd className="m-0 mb-2 whitespace-pre-wrap break-words sm:mb-0">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
