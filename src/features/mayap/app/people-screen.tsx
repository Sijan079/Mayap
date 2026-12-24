"use client";

import { Archive, Download, Pencil, Plus, Search, Upload } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BackLink, ConfirmDialog, FloatingAdd, HeaderButton, Pager, Problem, RestoreButton, RowMenu, Tabs } from "@/features/mayap/ui/parts";
import { RowsSkeleton } from "@/features/mayap/ui/page-skeleton";
import { request } from "@/features/mayap/ui/request";
import { showSaved } from "@/features/mayap/ui/saved";
import { avatar, card, count, field, heading, initials, page as pageStyle, tableHead, title } from "@/features/mayap/ui/styles";
import { usePending } from "@/features/mayap/ui/use-pending";
import type { PeopleListResult, PersonDetailRecord, PersonListItem, TeamRecord } from "@/features/mayap/people/people-types";
import { ARCHIVED_FILTER, pageWindow, peopleFilter } from "@/features/mayap/people/people-view";
import PersonDialog from "@/features/mayap/people/person-dialog";
import ImportDialog from "@/features/mayap/people/import-dialog";
import TeamBar from "@/features/mayap/people/team-bar";
import ExportDialog from "@/features/mayap/people/export-dialog";

// People through the workspace API: add, edit, archive and restore.

type Props = { workspaceSlug: string; initial: PeopleListResult; initialFilter: string; total: number; teams: TeamRecord[] };

export default function PeopleScreen({ workspaceSlug, initial, initialFilter, total, teams }: Props) {
  const [result, setResult] = useState(initial);
  const canEdit = result.canEdit === true;
  // The address holds the team tab, so a refresh or the Back button keeps it.
  const teamId = peopleFilter(useSearchParams().get("team"), teams, canEdit);
  const archivedView = teamId === ARCHIVED_FILTER;
  const [query, setQuery] = useState("");
  // The page number belongs to one tab: another tab starts at page 1.
  const [at, setAt] = useState({ teamId, page: 1 });
  const page = at.teamId === teamId ? at.page : 1;
  const setPage = (next: number) => setAt({ teamId, page: next });
  const chooseTeam = (id: string) => {
    window.history.replaceState(null, "", id ? `?team=${encodeURIComponent(id)}` : window.location.pathname);
    setAt({ teamId: id, page: 1 });
  };
  const [failed, setFailed] = useState(false);
  // What the rows on screen were loaded for. Until it catches up, the page shows that it is loading.
  const [loadedFor, setLoadedFor] = useState({ teamId: initialFilter, page: 1, search: "" });
  const asked = query.trim();
  const elsewhere = loadedFor.teamId !== teamId || (loadedFor.page !== page && loadedFor.search === asked);
  const waiting = !failed && (elsewhere || loadedFor.search !== asked);
  const { run, pending } = usePending();
  const [open, setOpen] = useState<PersonListItem | null>(null);
  const [dialog, setDialog] = useState<{ id?: string } | null>(null);
  const [archiving, setArchiving] = useState<PersonListItem | null>(null);
  const [reload, setReload] = useState(0);
  const [everyone, setEveryone] = useState(total);
  const [problem, setProblem] = useState("");
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  // Opening People from the menu brings a fresh list from the server: show it at once.
  const [arrived, setArrived] = useState(initial);
  if (arrived !== initial) {
    setArrived(initial);
    if (teamId === initialFilter && !query.trim() && page === 1) {
      setResult(initial);
      setLoadedFor({ teamId, page: 1, search: "" });
    }
  }
  const firstRun = useRef(true);
  const canCreate = result.canCreate === true;

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      // Coming back with the Back button can bring the list of another tab.
      if (teamId === initialFilter) return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setFailed(false);
      const params = new URLSearchParams({ page: String(page), pageSize: String(initial.pageSize) });
      if (query.trim()) params.set("search", query.trim());
      if (archivedView) params.set("archived", "1");
      else if (teamId) params.set("teamId", teamId);
      try {
        const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("load failed");
        const next = (await response.json()) as PeopleListResult;
        setResult(next);
        setLoadedFor({ teamId, page, search: query.trim() });
        if (!query.trim() && !teamId) setEveryone(next.total);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setFailed(true);
      }
    }, query ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [workspaceSlug, query, teamId, archivedView, page, initial.pageSize, initialFilter, reload]);

  const base = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people`;
  async function move(id: string, step: "archive" | "restore") {
    setProblem("");
    await request(`${step} this person`, `${base}/${encodeURIComponent(id)}/${step}`, { method: "POST" });
    // Off this list at once, so it cannot be pressed again; the fresh list follows.
    setResult((now) => ({ ...now, items: now.items.filter((person) => person.id !== id), total: Math.max(0, now.total - 1) }));
    setPicked((now) => new Set([...now].filter((picked) => picked !== id)));
    setEveryone((now) => now + (step === "archive" ? -1 : 1));
    setArchiving(null);
    setOpen(null);
    showSaved(step === "archive" ? "Archived" : "Restored");
    setReload((value) => value + 1);
  }
  const restore = (person: PersonListItem) => run(person.id, () => move(person.id, "restore").catch((failure: Error) => setProblem(failure.message)));
  const saved = () => {
    showSaved();
    setProblem("");
    setDialog(null);
    setOpen(null);
    setReload((value) => value + 1);
  };
  const dialogEl = (
    <>
      {dialog ? <PersonDialog workspaceSlug={workspaceSlug} teams={teams} personId={dialog.id} onClose={() => setDialog(null)} onSaved={saved} /> : null}
      {archiving ? (
        <ConfirmDialog heading={`Archive ${archiving.name}?`} label="Archive" Icon={Archive} onConfirm={() => move(archiving.id, "archive")} onClose={() => setArchiving(null)}>
          <p className="m-0 text-my-ink-mid">Hidden from People. Data is kept.</p>
        </ConfirmDialog>
      ) : null}
    </>
  );

  if (open) {
    return (
      <>
        <PersonDetail workspaceSlug={workspaceSlug} person={open} canEdit={canEdit} onBack={() => setOpen(null)} onEdit={() => setDialog({ id: open.id })} onArchive={() => setArchiving(open)} problem={problem} reload={reload} />
        {dialogEl}
      </>
    );
  }

  const people = result.items;
  const selectable = canEdit && !archivedView;
  const pageIds = people.map((person) => person.id);
  const pageTicked = pageIds.length > 0 && pageIds.every((id) => picked.has(id));
  const tick = (ids: string[], on: boolean) => {
    setPicked((current) => {
      const next = new Set(current);
      for (const id of ids) if (on) next.add(id); else next.delete(id);
      return next;
    });
  };
  // Everyone the tab and search match, not only this page.
  async function tickAll() {
    const ids: string[] = [];
    for (let at = 1; ids.length < result.total; at += 1) {
      const params = new URLSearchParams({ page: String(at), pageSize: "100", search: query.trim(), teamId });
      const response = await request("select everyone", `${base}?${params}`);
      const next = (await response.json()) as PeopleListResult;
      if (next.items.length === 0) break;
      ids.push(...next.items.map((person) => person.id));
    }
    tick(ids, true);
  }
  const shown = pageWindow(result.page, result.pageSize, result.total);
  const hasNext = result.page * result.pageSize < result.total;
  const tabs = [{ id: "", name: "All" }, ...teams.map((team) => ({ id: team.id, name: team.name })), { id: "none", name: "No team" }, ...(canEdit ? [{ id: ARCHIVED_FILTER, name: "Archived" }] : [])];
  const more = (person: PersonListItem) => (
    <RowMenu name={person.name} actions={[{ label: "Edit", Icon: Pencil, run: () => setDialog({ id: person.id }) }, { label: "Archive", Icon: Archive, run: () => setArchiving(person) }]} />
  );

  return (
    <>
    <main className={`${pageStyle} pb-24 sm:pb-8`}>
      <div className="flex items-center justify-between gap-3">
        <h1 className={`${title} flex items-baseline gap-2`}>People <span className={count}>{everyone}</span></h1>
        <div className="flex shrink-0 items-center gap-3">
          {result.canImport ? <HeaderButton label="Import" Icon={Upload} onClick={() => setImporting(true)} /> : null}
          {result.canExport ? <HeaderButton label="Export" Icon={Download} onClick={() => setExporting(true)} /> : null}
          {canCreate ? <HeaderButton primary phone={false} label="Add person" Icon={Plus} onClick={() => setDialog({})} /> : null}
        </div>
      </div>

      <label className="relative block">
        <span className="sr-only">Search people</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search people" className={`${field} pl-11`} />
      </label>

      <Tabs label="Teams" items={tabs} value={teamId} onChange={chooseTeam} />

      <Problem text={failed ? "Could not load people. Check your connection." : ""} />
      <Problem text={problem} />

      {/* Another tab or page: stand-in rows. Typing keeps the rows, faded, until the new ones come. */}
      {elsewhere ? (waiting ? <RowsSkeleton label="Loading people" rows={6} /> : null) : <>
      {/* Phone: a list entry per person. */}
      <ul aria-busy={waiting} className={`${card} m-0 list-none divide-y divide-my-line overflow-hidden p-0 transition-opacity sm:hidden ${waiting ? "opacity-50" : ""}`}>
        {people.map((person) => (
          <li key={person.id} className={`relative flex items-center ${archivedView ? "" : "hover:bg-my-sand"}`}>
            {selectable ? (
              <label className="relative z-10 -mr-1 flex min-h-16 w-11 shrink-0 cursor-pointer items-center pl-4">
                <input type="checkbox" aria-label={`Select ${person.name}`} checked={picked.has(person.id)} onChange={(event) => tick([person.id], event.target.checked)} className="h-5 w-5 accent-my-brand" />
              </label>
            ) : null}
            {archivedView ? (
              <div className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-3">
                <span className={`${avatar} h-10 w-10 text-sm`}>{initials(person.name)}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{person.name}</span>
                <RestoreButton name={person.name} busy={pending(person.id)} onClick={() => void restore(person)} />
              </div>
            ) : (
              <button type="button" onClick={() => setOpen(person)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left after:absolute after:inset-0">
                <span className={`${avatar} h-10 w-10 text-sm`}>{initials(person.name)}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{person.name}</span>
                  <span className="truncate text-sm text-my-ink-muted">{person.team}</span>
                </span>
              </button>
            )}
            {canEdit && !archivedView ? <span className="pr-1">{more(person)}</span> : null}
          </li>
        ))}
        {people.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No people.</li> : null}
      </ul>

      {/* Large screens: a table, Name left-aligned, every other column centred. */}
      <div aria-busy={waiting} className={`${card} relative hidden overflow-x-auto transition-opacity sm:block ${waiting ? "opacity-50" : ""}`}>
        <table className="w-full border-collapse">
          <thead className={tableHead}>
            <tr>
              <th scope="col" className="px-4 py-3 text-left">
                <span className="flex items-center gap-3">
                  {selectable ? <input type="checkbox" aria-label="Select everyone on this page" checked={pageTicked} onChange={(event) => tick(pageIds, event.target.checked)} className="h-5 w-5 accent-my-brand" /> : null}
                  Name
                </span>
              </th>
              <th scope="col" className="px-4 py-3 text-center">Team</th>
              <th scope="col" className="hidden px-4 py-3 text-center lg:table-cell">Status</th>
              <th scope="col" className="hidden px-4 py-3 text-center lg:table-cell">Added</th>
              <th scope="col" className="sticky right-0 w-14 bg-my-sand px-2 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} className={`group relative border-t border-my-line ${archivedView ? "" : "hover:bg-my-sand"}`}>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-3">
                  {selectable ? <input type="checkbox" aria-label={`Select ${person.name}`} checked={picked.has(person.id)} onChange={(event) => tick([person.id], event.target.checked)} className="relative z-10 h-5 w-5 shrink-0 accent-my-brand" /> : null}
                  {archivedView ? (
                    <span className="flex min-h-10 items-center gap-3 whitespace-nowrap font-semibold text-my-ink"><span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>{person.name}</span>
                  ) : (
                    <button type="button" onClick={() => setOpen(person)} className="flex min-h-10 items-center gap-3 whitespace-nowrap text-left font-semibold text-my-ink after:absolute after:inset-0">
                      <span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>
                      {person.name}
                    </button>
                  )}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-center">{person.team}</td>
                <td className="hidden whitespace-nowrap px-4 py-3 text-center lg:table-cell">{person.status}</td>
                <td className="hidden whitespace-nowrap px-4 py-3 text-center text-my-ink-mid lg:table-cell">{person.added}</td>
                <td className={`sticky right-0 z-10 bg-my-card bg-clip-padding px-2 py-3 text-center ${archivedView ? "" : "group-hover:bg-my-sand"}`}>
                  {canEdit ? (archivedView ? <RestoreButton name={person.name} busy={pending(person.id)} onClick={() => void restore(person)} /> : more(person)) : null}
                </td>
              </tr>
            ))}
            {people.length === 0 ? <tr><td colSpan={5} className="px-4 py-6 text-my-ink-muted">No people.</td></tr> : null}
          </tbody>
        </table>
      </div>

      {result.total > 0 ? <Pager from={shown.from} to={shown.to} total={result.total} previous={result.page > 1 ? () => setPage(result.page - 1) : undefined} next={hasNext ? () => setPage(result.page + 1) : undefined} /> : null}
      </>}

      {canCreate && picked.size === 0 ? <FloatingAdd label="Add person" onClick={() => setDialog({})} /> : null}
      {selectable && picked.size > 0 ? (
        <TeamBar
          workspaceSlug={workspaceSlug}
          teams={teams}
          ids={[...picked]}
          total={result.total}
          selecting={pending("all")}
          onSelectAll={() => { setProblem(""); void run("all", () => tickAll().catch((failure: Error) => setProblem(failure.message))); }}
          onClear={() => setPicked(new Set())}
          onAdded={() => { setPicked(new Set()); setReload((value) => value + 1); }}
        />
      ) : null}
      {importing ? <ImportDialog workspaceSlug={workspaceSlug} onClose={() => setImporting(false)} onImported={() => { chooseTeam(""); setQuery(""); setReload((value) => value + 1); }} /> : null}
      {exporting ? <ExportDialog workspaceSlug={workspaceSlug} query={new URLSearchParams({ search: query.trim(), ...(archivedView ? { archived: "1" } : { teamId }) }).toString()} count={result.total} onClose={() => setExporting(false)} /> : null}
      {dialogEl}
    </main>
    </>
  );
}

function fieldText(type: string, value: string) {
  if (type === "YES_NO") return value === "yes" ? "Yes" : "No";
  if (type === "DATE") return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  return value;
}

function PersonDetail({ workspaceSlug, person, canEdit, onBack, onEdit, onArchive, problem, reload }: { workspaceSlug: string; person: PersonListItem; canEdit: boolean; onBack: () => void; onEdit: () => void; onArchive: () => void; problem: string; reload: number }) {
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

  // [label, value, key]: a workspace's own field may share a label, so rows are keyed by id.
  const details: [string, string, string?][] = [
    ...(detail?.phone ? [["Phone", detail.phone] as [string, string]] : []),
    ...(detail?.email ? [["Email", detail.email] as [string, string]] : []),
    ...(detail?.birthday ? [["Birthday", detail.birthday] as [string, string]] : []),
    ...(detail?.fields.filter((item) => item.value).map((item): [string, string, string] => [item.name, fieldText(item.type, item.value), item.id]) ?? []),
    ["Added", person.added],
  ];
  const actions = canEdit ? (
    <span className="flex shrink-0 gap-3">
      <HeaderButton label="Archive" Icon={Archive} onClick={onArchive} />
      <HeaderButton primary label="Edit" Icon={Pencil} onClick={onEdit} />
    </span>
  ) : null;
  const cell = (name: string, value: string, key: string, all = false) => (
    <div key={key} className={`flex min-w-0 flex-col gap-1 ${all ? "col-span-full" : ""}`}>
      <dt className="text-sm text-my-ink-muted">{name}</dt>
      <dd className="m-0 whitespace-pre-wrap break-words">{value}</dd>
    </div>
  );
  return (
    <main className={pageStyle}>
      {/* Narrow: the actions sit in the top row and the name gets a line of its own. */}
      <div className="flex min-h-12 items-center justify-between gap-3">
        <BackLink label="People" onClick={onBack} />
        <span className="hidden @max-[479px]:flex">{actions}</span>
      </div>
      <div className="flex items-center gap-4 @max-[479px]:flex-col @max-[479px]:gap-3 @max-[479px]:text-center">
        <span className={`${avatar} h-16 w-16 text-xl`}>{initials(person.name)}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-1 @max-[479px]:flex-none">
          <h1 className={`${title} !whitespace-normal !break-words`}>{person.name}</h1>
          <span className="text-my-ink-mid">{person.team} · {person.status}</span>
        </div>
        <span className="flex @max-[479px]:hidden">{actions}</span>
      </div>
      <Problem text={failed ? "Could not load this person. Go back and try again." : problem} />
      <section className={`${card} p-4 sm:p-6`}>
        <h2 className={`${heading} mb-4`}>Details</h2>
        <dl className="m-0 grid gap-x-8 gap-y-5 @min-[560px]:grid-cols-2 @min-[860px]:grid-cols-3">
          {details.map(([name, value, key]) => cell(name, value, key ?? name))}
          {detail?.notes ? cell("Notes", detail.notes, "notes", true) : null}
        </dl>
      </section>
    </main>
  );
}
