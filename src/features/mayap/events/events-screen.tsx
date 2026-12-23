"use client";

import { Check, ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { avatar, btnPrimary, btnSecondary, card, chip, field, initials } from "@/features/mayap/ui/styles";
import { attendeesOn, countMarks } from "./attendance";
import { Dialog, icon, page, SampleChip, shortDate, tab, title, typeTone } from "./parts";
import { EVENT_TYPES, TODAY, type ChurchDate, type EventType } from "./sample-events";
import { addEvent, useEventStore } from "./store";

const PAGE_SIZE = 7;

export default function EventsScreen({ workspaceSlug }: { workspaceSlug: string }) {
  const { dates, people } = useEventStore();
  const [view, setView] = useState<"upcoming" | "past">("past");
  const [type, setType] = useState("");
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(1);
  const [adding, setAdding] = useState(false);
  const base = `/w/${encodeURIComponent(workspaceSlug)}/events`;

  const isPast = (item: ChurchDate) => item.date < TODAY;
  const expected = (item: ChurchDate) => attendeesOn(people, item.date).map((person) => person.id);
  const wanted = query.trim().toLowerCase();
  const matching = dates.filter((item) => (!type || item.type === type) && `${item.type} ${item.checker} ${shortDate(item.date)}`.toLowerCase().includes(wanted));
  const past = matching.filter(isPast).sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = matching.filter((item) => !isPast(item)).sort((a, b) => a.date.localeCompare(b.date));
  const rows = view === "past" ? past : upcoming;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(at, pages);
  const shown = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const present = (item: ChurchDate) => (isPast(item) || Object.keys(item.marks).length > 0 ? countMarks(expected(item), item.marks).present : null);

  return (
    <main className={`${page} pb-24 sm:pb-8`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3"><h1 className={title}>Events</h1><SampleChip /></div>
        <button type="button" onClick={() => setAdding(true)} className={`${btnPrimary} shrink-0 whitespace-nowrap max-sm:hidden`}><Plus className={icon} strokeWidth={2} aria-hidden="true" />Add event</button>
      </div>
      <div className="flex gap-3">
        <label className="relative block min-w-0 flex-1 sm:max-w-[320px]">
          <span className="sr-only">Search events</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setAt(1); }} placeholder="Search events" className={`${field} pl-11`} />
        </label>
        <select aria-label="Type" value={type} onChange={(event) => { setType(event.target.value); setAt(1); }} className={`${field} !w-auto sm:ml-auto`}>
          <option value="">All types</option>
          {EVENT_TYPES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <div role="tablist" aria-label="Events" className="flex gap-1">
        {([["upcoming", "Upcoming", upcoming.length], ["past", "Past", past.length]] as const).map(([value, label, total]) => (
          <button key={value} type="button" role="tab" aria-selected={view === value} onClick={() => { setView(value); setAt(1); }} className={tab(view === value)}>{label} <span className="tabular-nums">{total}</span></button>
        ))}
      </div>

      <ul className={`${card} m-0 list-none divide-y divide-my-line overflow-hidden p-0 @min-[720px]:hidden`}>
        {shown.map((item) => (
          <li key={item.id}>
            <Link href={`${base}/${item.id}`} className="flex min-h-[72px] items-center gap-3 px-4 py-3 text-my-ink no-underline hover:bg-my-sand">
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-semibold">{item.type}</span>
                <span className="flex items-center gap-2 text-sm text-my-ink-muted"><span className={`${chip} ${typeTone[item.type]}`}>{shortDate(item.date)}</span><span className="truncate">{item.checker}</span></span>
              </span>
              {present(item) === null ? null : <span className="font-semibold tabular-nums">{present(item)}<span className="font-normal text-my-ink-muted"> / {expected(item).length}</span></span>}
              <ChevronRight className="h-5 w-5 shrink-0 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </li>
        ))}
        {shown.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No events.</li> : null}
      </ul>

      <div className={`${card} relative hidden overflow-hidden @min-[720px]:block`}>
        <table className="w-full border-collapse">
          <thead className="bg-my-sand text-sm font-semibold text-my-ink-mid">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Event</th>
              <th scope="col" className="px-4 py-3 text-center">Date</th>
              <th scope="col" className="px-4 py-3 text-left">Checker</th>
              <th scope="col" className="px-4 py-3 text-center">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((item) => {
              const count = present(item);
              return (
                <tr key={item.id} className="relative border-t border-my-line hover:bg-my-sand">
                  <td className="px-4 py-3">
                    {/* The link covers the whole row. */}
                    <Link href={`${base}/${item.id}`} className={`${chip} ${typeTone[item.type]} min-h-10 px-3 !text-base no-underline after:absolute after:inset-0`}>{item.type}</Link>
                  </td>
                  <td className="px-4 py-3 text-center whitespace-nowrap">{shortDate(item.date)}</td>
                  <td className="px-4 py-3"><span className="flex items-center gap-2 whitespace-nowrap"><span className={`${avatar} h-8 w-8 text-xs`}>{initials(item.checker)}</span>{item.checker}</span></td>
                  <td className="px-4 py-3">
                    {count === null ? null : (
                      <span className="flex items-center justify-center gap-3 whitespace-nowrap">
                        <span className="h-2 w-28 overflow-hidden rounded-full bg-my-sand @max-[859px]:hidden"><span className="block h-full bg-my-brand" style={{ width: `${(count / Math.max(1, expected(item).length)) * 100}%` }} /></span>
                        <span className="tabular-nums">{count} of {expected(item).length}</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {shown.length === 0 ? <tr><td colSpan={4} className="px-4 py-6 text-my-ink-muted">No events.</td></tr> : null}
          </tbody>
        </table>
      </div>

      {pages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-my-ink-muted tabular-nums">{(current - 1) * PAGE_SIZE + 1} to {(current - 1) * PAGE_SIZE + shown.length} of {rows.length}</span>
          <span className="flex gap-2">
            <button type="button" disabled={current === 1} onClick={() => setAt(current - 1)} className={btnSecondary}>Previous</button>
            <button type="button" disabled={current === pages} onClick={() => setAt(current + 1)} className={btnSecondary}>Next</button>
          </span>
        </div>
      ) : null}

      <button type="button" onClick={() => setAdding(true)} className={`${btnPrimary} fixed bottom-[calc(88px+env(safe-area-inset-bottom))] right-4 z-30 rounded-full shadow-my-popover sm:!hidden`}><Plus className={icon} strokeWidth={2} aria-hidden="true" />Add event</button>
      {adding ? <AddEvent checkers={people.slice(0, 6).map((person) => person.name)} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); setView("upcoming"); setAt(1); }} /> : null}
    </main>
  );
}

function AddEvent({ checkers, onClose, onSaved }: { checkers: string[]; onClose: () => void; onSaved: () => void }) {
  const [type, setType] = useState<EventType>(EVENT_TYPES[0]);
  const [date, setDate] = useState("2026-12-27");
  const [weekly, setWeekly] = useState(true);
  const [checker, setChecker] = useState(checkers[0]);
  const label = "flex min-w-0 flex-col gap-2 font-semibold";
  return (
    <Dialog
      heading="Add event"
      onClose={onClose}
      onSubmit={() => { if (date >= TODAY) { addEvent({ type, date, checker, weekly }); onSaved(); } }}
      submit={<button type="submit" className={btnPrimary}><Check className={icon} strokeWidth={2} aria-hidden="true" />Save</button>}
    >
      <label className={label}>Type<select value={type} onChange={(event) => setType(event.target.value as EventType)} className={`${field} font-normal`}>{EVENT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
      <div className="grid grid-cols-2 gap-4">
        <label className={label}>Date<input type="date" required min={TODAY} value={date} onChange={(event) => setDate(event.target.value)} className={`${field} font-normal`} /></label>
        <label className={label}>Repeat<select value={weekly ? "weekly" : ""} onChange={(event) => setWeekly(event.target.value === "weekly")} className={`${field} font-normal`}><option value="">Never</option><option value="weekly">Weekly</option></select></label>
      </div>
      <label className={label}>Checker<select value={checker} onChange={(event) => setChecker(event.target.value)} className={`${field} font-normal`}>{checkers.map((item) => <option key={item}>{item}</option>)}</select></label>
    </Dialog>
  );
}
