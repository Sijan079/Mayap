"use client";

import { CheckCheck, Eye, EyeOff, Paperclip, Pencil, Plus, Search, Tags, Trash2, UserRoundCog } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BusyIcon, Dialog, FloatingAdd, HeaderButton, Pager, Problem, RowMenu, SubmitButton, Tabs } from "@/features/mayap/ui/parts";
import { repeatable } from "@/features/mayap/ui/pending";
import { SavedMessage, showSaved } from "@/features/mayap/ui/saved";
import { avatar, btnGhost, btnSecondary, card, chip, field, initials, label, page, tableHead, title } from "@/features/mayap/ui/styles";
import { readJson } from "@/features/mayap/ui/request";
import { usePending } from "@/features/mayap/ui/use-pending";
import { addDays } from "./event-rules";
import type { EventRecord, EventsData, EventTypeRecord } from "./event-types";
import { eventsUrl, send, shortDate, typeTone } from "./parts";

const PAGE_SIZE = 7;

export default function EventsScreen({ workspaceSlug, initial }: { workspaceSlug: string; initial: EventsData }) {
  const [data, setData] = useState(initial);
  const [type, setType] = useState("");
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(1);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<EventRecord | null>(null);
  const [managing, setManaging] = useState(false);
  const [acting, setActing] = useState<{ item: EventRecord; action: RowAction } | null>(null);
  const base = `/w/${encodeURIComponent(workspaceSlug)}/events`;

  const { today, canManage, events: dates, types } = data;
  const reload = async () => {
    const next = await readJson<EventsData>(eventsUrl(workspaceSlug));
    if (next) setData(next);
  };

  // The browser's Back button can bring the page up with old counts, so ask again on arrival.
  useEffect(() => {
    let live = true;
    void fetch(eventsUrl(workspaceSlug), { cache: "no-store" })
      .then(async (response) => { if (response.ok && live) setData((await response.json()) as EventsData); })
      .catch(() => {});
    return () => { live = false; };
  }, [workspaceSlug]);

  const isPast = (item: EventRecord) => item.date < today;
  const more = (item: EventRecord) => (
    <RowMenu
      name={`${item.type}, ${shortDate(item.date)}`}
      actions={[
        ...(isPast(item) && !item.finished ? [{ label: "Mark as done", Icon: CheckCheck, run: () => setActing({ item, action: "done" }) }] : []),
        { label: "Edit", Icon: Pencil, run: () => setEditing(item) },
        { label: "Reassign", Icon: UserRoundCog, run: () => setActing({ item, action: "reassign" }) },
        { label: "Delete", Icon: Trash2, danger: true, run: () => setActing({ item, action: "delete" }) },
      ]}
    />
  );
  const statusTag = (item: EventRecord) =>
    item.date > today ? <span className={`${chip} shrink-0 whitespace-nowrap bg-my-brand-tint text-my-brand`}>Upcoming</span>
    : isPast(item) && !item.finished ? <span className={`${chip} shrink-0 whitespace-nowrap bg-my-danger-wash text-my-danger`}>Not done</span>
    : null;
  const files = (item: EventRecord) => (item.files === 0 ? null : <span role="img" aria-label={`${item.files} ${item.files === 1 ? "file" : "files"}`} className="inline-flex shrink-0 items-center gap-1 text-sm text-my-ink-muted"><Paperclip className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{item.files}</span>);
  const wanted = query.trim().toLowerCase();
  const matching = dates.filter((item) => (!type || item.typeId === type) && `${item.title} ${item.type} ${item.checker} ${shortDate(item.date)}`.toLowerCase().includes(wanted));
  // One list: today and what is coming, soonest first, then what has passed, newest first.
  const rows = [...matching].sort((a, b) => (isPast(a) === isPast(b) ? (isPast(a) ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)) : isPast(a) ? 1 : -1));
  // A hidden type keeps its filter while events still use it.
  const filters = [{ id: "", name: "All" }, ...types.filter((item) => item.active || dates.some((event) => event.typeId === item.id))];
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(at, pages);
  const shown = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const present = (item: EventRecord) => (isPast(item) || item.present > 0 ? item.present : null);

  return (
    <main className={`${page} pb-24 sm:pb-8`}>
      <div className="flex items-center justify-between gap-3">
        <h1 className={title}>Events</h1>
        {canManage ? (
          <span className="flex shrink-0 gap-3">
            <HeaderButton label="Types" Icon={Tags} onClick={() => setManaging(true)} />
            <HeaderButton primary phone={false} label="Add event" Icon={Plus} onClick={() => setAdding(true)} />
          </span>
        ) : null}
      </div>
      <label className="relative block">
        <span className="sr-only">Search events</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setAt(1); }} placeholder="Search events" className={`${field} pl-11`} />
      </label>
      <Tabs label="Types" items={filters} value={type} onChange={(id) => { setType(id); setAt(1); }} />

      <ul className={`${card} m-0 list-none divide-y divide-my-line overflow-hidden p-0 @min-[720px]:hidden`}>
        {shown.map((item) => (
          <li key={item.id} className="relative flex items-center hover:bg-my-sand">
            <Link href={`${base}/${item.id}`} className="flex min-h-[72px] min-w-0 flex-1 items-center gap-3 px-4 py-3 text-my-ink no-underline after:absolute after:inset-0">
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-semibold">{shortDate(item.date)}{item.title ? <span className="font-medium text-my-ink-mid"> · {item.title}</span> : null}</span>
                <span className="flex items-center gap-2 text-sm text-my-ink-muted"><span className={`${chip} shrink-0 whitespace-nowrap ${typeTone(item.type)}`}>{item.type}</span><span className="truncate">{item.checker}</span>{statusTag(item)}{files(item)}</span>
              </span>
              {present(item) === null ? null : <span className="font-semibold tabular-nums">{present(item)}<span className="font-normal text-my-ink-muted"> / {item.total}</span></span>}
            </Link>
            {canManage ? <span className="pr-1">{more(item)}</span> : <span className="w-2" />}
          </li>
        ))}
        {shown.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No events.</li> : null}
      </ul>

      <div className={`${card} relative hidden overflow-hidden @min-[720px]:block`}>
        <table className="w-full border-collapse">
          <thead className={tableHead}>
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Date</th>
              <th scope="col" className="px-4 py-3 text-center">Event</th>
              <th scope="col" className="px-4 py-3 text-center">Checker</th>
              <th scope="col" className="px-4 py-3 text-center">Attendance</th>
              {canManage ? <th scope="col" className="w-16 px-2 py-3"><span className="sr-only">More</span></th> : null}
            </tr>
          </thead>
          <tbody>
            {shown.map((item) => {
              const count = present(item);
              return (
                <tr key={item.id} className="relative border-t border-my-line hover:bg-my-sand">
                  <td className="px-4 py-3 whitespace-nowrap">
                    {/* The link covers the whole row. */}
                    <span className="flex items-center gap-2"><Link href={`${base}/${item.id}`} className="inline-flex min-h-10 items-center font-semibold text-my-ink no-underline after:absolute after:inset-0">{shortDate(item.date)}</Link>{statusTag(item)}{files(item)}</span>
                    {item.title ? <span className="block max-w-[240px] truncate text-my-ink-mid @max-[859px]:max-w-[180px]">{item.title}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-center"><span className={`${chip} whitespace-nowrap ${typeTone(item.type)}`}>{item.type}</span></td>
                  <td className="px-4 py-3"><span className="flex items-center justify-center gap-2 whitespace-nowrap"><span className={`${avatar} h-8 w-8 text-xs`}>{initials(item.checker)}</span>{item.checker}</span></td>
                  <td className="px-4 py-3">
                    {count === null ? null : (
                      <span className="flex items-center justify-center gap-3 whitespace-nowrap">
                        <span className="h-2 w-28 overflow-hidden rounded-full bg-my-sand @max-[859px]:hidden"><span className="block h-full bg-my-brand" style={{ width: `${(count / Math.max(1, item.total)) * 100}%` }} /></span>
                        <span className="tabular-nums">{count} of {item.total}</span>
                      </span>
                    )}
                  </td>
                  {canManage ? <td className="px-2 py-3 text-center">{more(item)}</td> : null}
                </tr>
              );
            })}
            {shown.length === 0 ? <tr><td colSpan={canManage ? 5 : 4} className="px-4 py-6 text-my-ink-muted">No events.</td></tr> : null}
          </tbody>
        </table>
      </div>

      {rows.length > 0 ? <Pager from={(current - 1) * PAGE_SIZE + 1} to={(current - 1) * PAGE_SIZE + shown.length} total={rows.length} previous={current > 1 ? () => setAt(current - 1) : undefined} next={current < pages ? () => setAt(current + 1) : undefined} /> : null}

      {canManage ? <FloatingAdd label="Add event" onClick={() => setAdding(true)} /> : null}
      {adding || editing ? (
        <EventForm
          url={eventsUrl(workspaceSlug)}
          data={data}
          event={editing}
          onClose={() => { setAdding(false); setEditing(null); }}
          onSaved={async () => { await reload(); if (adding) setAt(1); setAdding(false); setEditing(null); }}
        />
      ) : null}
      {acting ? <RowDialog url={`${eventsUrl(workspaceSlug)}/${acting.item.id}`} data={data} {...acting} onClose={() => setActing(null)} onSaved={async () => { await reload(); setActing(null); }} /> : null}
      {managing ? <TypesDialog url={`${eventsUrl(workspaceSlug)}/types`} types={types} onClose={() => setManaging(false)} onChanged={reload} /> : null}
    </main>
  );
}

function EventForm({ url, data, event, onClose, onSaved }: { url: string; data: EventsData; event: EventRecord | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const types = data.types.filter((item) => item.active || item.id === event?.typeId);
  const [typeId, setTypeId] = useState(event?.typeId ?? types[0]?.id ?? "");
  const [date, setDate] = useState(event?.date ?? addDays(data.today, (7 - new Date(`${data.today}T00:00:00Z`).getUTCDay()) % 7));
  const [weekly, setWeekly] = useState(true);
  const [scope, setScope] = useState<"this" | "later">("this");
  const [checkerUserId, setChecker] = useState(event?.checkerUserId ?? data.checkers[0]?.userId ?? "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const now = JSON.stringify([typeId, date, weekly, scope, checkerUserId]);
  const [start] = useState(now);
  const [withId] = useState(repeatable);

  const run = async (request: () => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    const error = await request();
    if (error) {
      setBusy(false);
      return setProblem(error);
    }
    // Still busy until the list shows it.
    await onSaved();
    showSaved();
  };

  return (
    <Dialog
      heading={event ? "Edit event" : "Add event"}
      onClose={onClose}
      onSubmit={() => run(() => (event ? send("save the event", `${url}/${event.id}`, "PATCH", { typeId, date, checkerUserId, scope }) : send("add the event", url, "POST", withId({ typeId, date, checkerUserId, weekly }))))}
      busy={busy}
      dirty={now !== start}
      submit={<SubmitButton label="Save" busy={busy} disabled={!typeId || !checkerUserId} />}
    >
      <Problem text={problem} />
      <label className={label}>Type<select value={typeId} onChange={(change) => setTypeId(change.target.value)} className={field}>{types.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <div className="grid grid-cols-2 gap-4">
        <label className={label}>Date<input type="date" required value={date} onChange={(change) => setDate(change.target.value)} className={field} /></label>
        {event === null ? (
          <label className={label}>Repeat<select value={weekly ? "weekly" : ""} onChange={(change) => setWeekly(change.target.value === "weekly")} className={field}><option value="">Never</option><option value="weekly">Weekly</option></select></label>
        ) : event.weekly ? (
          <label className={label}>Change<select value={scope} onChange={(change) => setScope(change.target.value as "this" | "later")} className={field}><option value="this">This date</option><option value="later">This and later</option></select></label>
        ) : null}
      </div>
      <label className={label}>Checker<select value={checkerUserId} onChange={(change) => setChecker(change.target.value)} className={field}>{data.checkers.map((item) => <option key={item.userId} value={item.userId}>{item.name}</option>)}</select></label>
    </Dialog>
  );
}

type RowAction = "reassign" | "delete" | "done";

function RowDialog({ url, data, item, action, onClose, onSaved }: { url: string; data: EventsData; item: EventRecord; action: RowAction; onClose: () => void; onSaved: () => Promise<void> }) {
  const [scope, setScope] = useState<"this" | "later">("this");
  const [checkerUserId, setChecker] = useState(item.checkerUserId);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const remove = action === "delete";
  const finish = action === "done";
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    const error = await (finish ? send("mark the event as done", `${url}/done`, "POST") : remove ? send("delete the event", `${url}/cancel`, "POST", { scope }) : send("reassign the event", url, "PATCH", { checkerUserId, scope }));
    if (error) {
      setBusy(false);
      return setProblem(error);
    }
    await onSaved();
    showSaved(finish ? "Marked as done" : remove ? "Deleted" : "Saved");
  };
  return (
    <Dialog
      heading={finish ? "Mark as done?" : remove ? "Delete event?" : "Reassign event"}
      onClose={onClose}
      onSubmit={() => void save()}
      busy={busy}
      submit={remove ? <SubmitButton danger label="Delete" Icon={Trash2} busy={busy} /> : <SubmitButton label={finish ? "Done" : "Save"} busy={busy} />}
    >
      <Problem text={problem} />
      <p className="m-0 font-semibold">{item.type}, {shortDate(item.date)}</p>
      {finish ? <p className="m-0">{item.present} of {item.total} marked present. Everyone not marked will be counted absent.</p> : null}
      {remove || finish ? null : <label className={label}>Checker<select value={checkerUserId} onChange={(event) => setChecker(event.target.value)} className={field}>{data.checkers.map((checker) => <option key={checker.userId} value={checker.userId}>{checker.name}</option>)}</select></label>}
      {item.weekly && !finish ? <label className={label}>Change<select value={scope} onChange={(event) => setScope(event.target.value as "this" | "later")} className={field}><option value="this">This date</option><option value="later">This and later</option></select></label> : null}
    </Dialog>
  );
}

function TypesDialog({ url, types, onClose, onChanged }: { url: string; types: EventTypeRecord[]; onClose: () => void; onChanged: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  // A name that could not be saved, so leaving asks first.
  const [unsaved, setUnsaved] = useState(false);
  const renaming = useRef(new Map<string, Promise<boolean>>());
  const { run, pending } = usePending();
  const save = async (request: Promise<string>, after?: () => void) => {
    const error = await request;
    setProblem(error);
    if (error) return false;
    showSaved();
    after?.();
    await onChanged();
    return true;
  };
  const rename = (item: EventTypeRecord): Promise<boolean> => {
    const next = names[item.id]?.trim();
    const going = renaming.current.get(item.id);
    if (going) return going;
    if (!next || next === item.name) return Promise.resolve(true);
    const saving = save(send("rename the type", `${url}/${item.id}`, "PATCH", { name: next })).then((saved) => {
      renaming.current.delete(item.id);
      setUnsaved(!saved);
      return saved;
    });
    renaming.current.set(item.id, saving);
    return saving;
  };
  // Names save when you leave the box, and closing leaves the box too.
  const close = async () => {
    if (unsaved || (await Promise.all(types.map(rename))).every(Boolean)) onClose();
  };
  return (
    <Dialog heading="Event types" close="Close" dirty={unsaved || Boolean(name.trim())} onClose={() => void close()} onSubmit={() => { if (name.trim()) void run("add", () => save(send("add the type", url, "POST", { name }), () => setName(""))); }}>
      {/* The page behind a dialog is out of reach, so this one shows the message itself. */}
      <SavedMessage />
      <Problem text={problem} />
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {types.map((item) => (
          <li key={item.id} className="flex items-center gap-2">
            <input aria-label={`Name of ${item.name}`} maxLength={40} value={names[item.id] ?? item.name} onChange={(change) => setNames({ ...names, [item.id]: change.target.value })} onBlur={() => void rename(item)} className={`${field} min-w-0 flex-1 ${item.active ? "" : "!text-my-ink-muted"}`} />
            <button type="button" disabled={pending(item.id)} aria-busy={pending(item.id)} onClick={() => void run(item.id, () => save(send(`${item.active ? "hide" : "show"} the type`, `${url}/${item.id}`, "PATCH", { active: !item.active })))} aria-label={`${item.active ? "Hide" : "Show"} ${item.name}`} title={item.active ? "Hide" : "Show"} className={`${btnGhost} w-11 shrink-0 !px-0`}><BusyIcon busy={pending(item.id)} Icon={item.active ? Eye : EyeOff} /></button>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2">
        <input aria-label="New type" placeholder="New type" maxLength={40} value={name} onChange={(change) => setName(change.target.value)} className={`${field} min-w-0 flex-1`} />
        <button type="submit" disabled={pending("add") || !name.trim()} aria-busy={pending("add")} className={`${btnSecondary} shrink-0`}><BusyIcon busy={pending("add")} Icon={Plus} strokeWidth={2} />Add</button>
      </div>
    </Dialog>
  );
}
