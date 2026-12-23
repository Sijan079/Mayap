"use client";

import { Check, CheckCheck, ChevronLeft, Plus, Search, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { avatar, btnPrimary, btnSecondary, card, chip, field, initials } from "@/features/mayap/ui/styles";
import { attendeesOn, countMarks, markAllPresent, nextMark, type Mark, type Marks } from "./attendance";
import { Dialog, icon, page, SampleChip, shortDate, tab, title, typeTone } from "./parts";
import { TEAMS, type ChurchDate } from "./sample-events";
import { addVisitor, saveMarks, useEventStore } from "./store";

export default function AttendanceScreen({ workspaceSlug, eventId }: { workspaceSlug: string; eventId: string }) {
  const { dates } = useEventStore();
  const event = dates.find((item) => item.id === eventId);
  const back = `/w/${encodeURIComponent(workspaceSlug)}/events`;
  if (event) return <Take key={event.id} event={event} back={back} />;
  return (
    <main className={page}>
      <h1 className={title}>Event not found</h1>
      <Link href={back} className={`${btnSecondary} self-start`}>Events</Link>
    </main>
  );
}

function Take({ event, back }: { event: ChurchDate; back: string }) {
  const { dates, people: everyone } = useEventStore();
  const people = attendeesOn(everyone, event.date);
  const [marks, setMarks] = useState<Marks>(event.marks);
  const [team, setTeam] = useState("");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);
  const [visitor, setVisitor] = useState(false);

  const counts = countMarks(people.map((person) => person.id), marks);
  const wanted = query.trim().toLowerCase();
  const shown = people.filter((person) => (!team || person.team === team) && person.name.toLowerCase().includes(wanted));
  const lastTwo = dates.filter((item) => item.type === event.type && item.date < event.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2).reverse();

  const change = (next: Marks) => { setSaved(false); setMarks(next); };
  const mark = (id: string, value: Mark | undefined) => {
    const next = { ...marks };
    if (value) next[id] = value;
    else delete next[id];
    change(next);
  };
  const save = () => { saveMarks(event.id, marks); setSaved(true); };
  const markAll = () => change(markAllPresent(shown.map((person) => person.id), marks));

  const dots = (id: string) => (
    <span className="inline-flex gap-1.5" role="img" aria-label={`Present ${lastTwo.filter((item) => item.marks[id] === "present").length} of the last ${lastTwo.length}`}>
      {lastTwo.map((item) => <span key={item.id} className={`h-2.5 w-2.5 rounded-full border-2 ${item.marks[id] === "present" ? "border-my-brand bg-my-brand" : "border-my-field-border"}`} />)}
    </span>
  );
  const segment = (id: string, value: Mark, label: string, Icon: typeof Check, on: string) => (
    <button type="button" aria-pressed={marks[id] === value} onClick={() => mark(id, marks[id] === value ? undefined : value)} className={`inline-flex min-h-11 items-center gap-1.5 border px-3 text-[15px] font-semibold first:rounded-l-[10px] last:rounded-r-[10px] ${marks[id] === value ? on : "border-my-line bg-my-card text-my-ink-mid hover:bg-my-sand"}`}>
      <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />{label}
    </button>
  );

  return (
    <main className={`${page} pb-28 sm:pb-8`}>
      <Link href={back} className="inline-flex min-h-11 items-center gap-1 self-start font-semibold text-my-brand no-underline"><ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />Events</Link>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className={`${title} !whitespace-normal`}>{event.type}</h1>
          <span className={`${chip} shrink-0 ${typeTone[event.type]}`}>{shortDate(event.date)}</span>
          <SampleChip />
        </div>
        <button type="button" onClick={save} aria-label={saved ? "Saved" : "Save"} className={`${btnPrimary} shrink-0 max-sm:hidden @max-[559px]:w-12 @max-[559px]:px-0`}><Check className={icon} strokeWidth={2} aria-hidden="true" /><span className="@max-[559px]:hidden">{saved ? "Saved" : "Save"}</span></button>
      </div>
      <div className="flex flex-wrap gap-3" role="status">
        <span className={`${chip} min-h-7 bg-my-success-wash px-2.5 !text-sm text-my-success`}>{counts.present} present</span>
        <span className={`${chip} min-h-7 bg-my-danger-wash px-2.5 !text-sm text-my-danger`}>{counts.absent} absent</span>
        <span className={`${chip} min-h-7 bg-my-sand px-2.5 !text-sm text-my-ink-mid`}>{counts.unmarked} unmarked</span>
      </div>
      <div className="flex items-center gap-3">
        <label className="relative block min-w-0 flex-1 sm:max-w-[320px]">
          <span className="sr-only">Search people</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
          <input type="search" value={query} onChange={(change) => setQuery(change.target.value)} placeholder="Search people" className={`${field} pl-11`} />
        </label>
        <span className="ml-auto flex shrink-0 gap-3">
          <button type="button" onClick={markAll} className={`${btnSecondary} whitespace-nowrap max-sm:hidden`}><CheckCheck className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="@max-[759px]:sr-only">Mark all present</span></button>
          <button type="button" onClick={() => setVisitor(true)} aria-label="Add visitor" title="Add visitor" className={`${btnSecondary} whitespace-nowrap @max-[759px]:w-12 @max-[759px]:px-0`}><UserPlus className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="@max-[759px]:hidden">Add visitor</span></button>
        </span>
      </div>
      <div role="tablist" aria-label="Teams" className="flex gap-1 overflow-x-auto">
        {["", ...TEAMS].map((name) => (
          <button key={name} type="button" role="tab" aria-selected={team === name} onClick={() => setTeam(name)} className={tab(team === name)}>{name || "All"}</button>
        ))}
      </div>

      <ul className={`${card} m-0 list-none divide-y divide-my-line overflow-hidden p-0 @min-[720px]:hidden`}>
        {shown.map((person) => (
          <li key={person.id}>
            {/* One big target: a tap moves from unmarked to present to absent. */}
            <button type="button" onClick={() => mark(person.id, nextMark(marks[person.id]))} aria-label={`${person.name}: ${marks[person.id] ?? "unmarked"}`} className={`flex min-h-[76px] w-full items-center gap-3 px-4 py-2 text-left ${marks[person.id] === "present" ? "bg-my-brand-tint" : ""}`}>
              <span className={`${avatar} h-10 w-10`}>{initials(person.name)}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-semibold">{person.name}</span>
                <span className="flex items-center gap-2 text-sm text-my-ink-muted">{person.team || "No team"}{dots(person.id)}</span>
              </span>
              <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${marks[person.id] === "present" ? "bg-my-brand text-my-on-brand" : marks[person.id] === "absent" ? "bg-my-danger-wash text-my-danger" : "border-2 border-my-field-border"}`}>
                {marks[person.id] === "present" ? <Check className="h-6 w-6" strokeWidth={2} aria-hidden="true" /> : marks[person.id] === "absent" ? <X className="h-6 w-6" strokeWidth={2} aria-hidden="true" /> : null}
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No people.</li> : null}
      </ul>

      <div className={`${card} relative hidden overflow-hidden @min-[720px]:block`}>
        <table className="w-full border-collapse">
          <thead className="bg-my-sand text-sm font-semibold text-my-ink-mid">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              <th scope="col" className="px-4 py-3 text-center">Team</th>
              <th scope="col" className="px-4 py-3 text-center">Last 2</th>
              <th scope="col" className="px-4 py-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((person) => (
              <tr key={person.id} className="border-t border-my-line">
                <td className="px-4 py-2.5"><span className="flex items-center gap-3 font-semibold"><span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>{person.name}</span></td>
                <td className="px-4 py-2.5 text-center text-my-ink-mid">{person.team || "No team"}</td>
                <td className="px-4 py-2.5 text-center">{dots(person.id)}</td>
                <td className="px-4 py-2.5">
                  <span className="flex justify-center">
                    {segment(person.id, "present", "Present", Check, "border-my-brand bg-my-brand text-my-on-brand")}
                    {segment(person.id, "absent", "Absent", X, "border-my-danger-wash bg-my-danger-wash text-my-danger")}
                  </span>
                </td>
              </tr>
            ))}
            {shown.length === 0 ? <tr><td colSpan={4} className="px-4 py-6 text-my-ink-muted">No people.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(65px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-my-line bg-my-card px-4 py-3 sm:hidden">
        <span className="flex-1 text-lg font-semibold tabular-nums">{counts.present}<span className="font-normal text-my-ink-muted"> of {people.length}</span></span>
        <button type="button" onClick={markAll} aria-label="Mark all present" className={`${btnSecondary} w-12 !px-0`}><CheckCheck className={icon} strokeWidth={1.75} aria-hidden="true" /></button>
        <button type="button" onClick={save} aria-label={saved ? "Saved" : "Save"} className={`${btnPrimary} ${saved ? "" : "w-12 !px-0"}`}><Check className={icon} strokeWidth={2} aria-hidden="true" />{saved ? "Saved" : null}</button>
      </div>
      {visitor ? <AddVisitor onClose={() => setVisitor(false)} onAdd={(name, to) => { mark(addVisitor(name, to, event.date), "present"); setVisitor(false); }} /> : null}
    </main>
  );
}

function AddVisitor({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string, team: string) => void }) {
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  return (
    <Dialog heading="Add visitor" onClose={onClose} onSubmit={() => { if (name.trim()) onAdd(name.trim(), team); }} submit={<button type="submit" disabled={!name.trim()} className={btnPrimary}><Plus className={icon} strokeWidth={2} aria-hidden="true" />Add</button>}>
      <label className="flex flex-col gap-2 font-semibold">Name<input type="text" required autoFocus maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className={`${field} font-normal`} /></label>
      <label className="flex flex-col gap-2 font-semibold">Team<select value={team} onChange={(event) => setTeam(event.target.value)} className={`${field} font-normal`}><option value="">No team</option>{TEAMS.map((item) => <option key={item}>{item}</option>)}</select></label>
    </Dialog>
  );
}
