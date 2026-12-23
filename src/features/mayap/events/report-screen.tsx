"use client";

import { Check, Download, Minus } from "lucide-react";
import { useState } from "react";
import { avatar, btnSecondary, card, field, initials } from "@/features/mayap/ui/styles";
import { attendeesOn, countMarks, rate, type Mark } from "./attendance";
import { icon, page, SampleChip, shortDate, title } from "./parts";
import { EVENT_TYPES, TODAY, type Attendee } from "./sample-events";
import { useEventStore } from "./store";

function Cell({ mark }: { mark: Mark | undefined }) {
  return (
    <span className="flex justify-center" role="img" aria-label={mark ?? "unmarked"}>
      {mark === "present" ? <Check className="h-5 w-5 text-my-brand" strokeWidth={2.5} aria-hidden="true" /> : mark === "absent" ? <Minus className="h-5 w-5 text-my-ink-muted" strokeWidth={2} aria-hidden="true" /> : <span className="h-1.5 w-1.5 rounded-full bg-my-line" />}
    </span>
  );
}

export default function ReportScreen() {
  const { dates, people } = useEventStore();
  const [type, setType] = useState<string>(EVENT_TYPES[0]);
  const [length, setLength] = useState(4);
  const shown = dates.filter((item) => item.type === type && (item.date < TODAY || (item.date === TODAY && Object.keys(item.marks).length > 0))).sort((a, b) => a.date.localeCompare(b.date)).slice(-length);
  const percent = (person: Attendee) => {
    const value = rate(person.id, shown, person.since);
    return value === null ? "" : `${value}%`;
  };
  const label = "flex min-w-0 flex-col gap-2 font-semibold";

  return (
    <main className={page}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3"><h1 className={title}>Attendance</h1><SampleChip /></div>
        <button type="button" disabled aria-label="Export" title="Export" className={`${btnSecondary} shrink-0 @max-[559px]:w-12 @max-[559px]:px-0`}><Download className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="@max-[559px]:hidden">Export</span></button>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:max-w-[500px]">
        <label className={label}>Event type<select value={type} onChange={(event) => setType(event.target.value)} className={`${field} font-normal`}>{EVENT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className={label}>Period<select value={length} onChange={(event) => setLength(Number(event.target.value))} className={`${field} font-normal`}><option value={2}>Last 2</option><option value={4}>Last 4</option></select></label>
      </div>

      <ul className={`${card} m-0 list-none divide-y divide-my-line p-0 @min-[640px]:hidden`}>
        {people.map((person) => (
          <li key={person.id} className="flex min-h-16 items-center gap-3 px-4 py-2">
            <span className={`${avatar} h-10 w-10`}>{initials(person.name)}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{person.name}</span>
            <span className="font-semibold tabular-nums">{percent(person)}</span>
          </li>
        ))}
      </ul>

      <div className={`${card} relative hidden overflow-x-auto @min-[640px]:block`}>
        <table className="w-full border-collapse">
          <thead className="bg-my-sand text-sm font-semibold text-my-ink-mid">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              {shown.map((item) => <th key={item.id} scope="col" className="whitespace-nowrap px-2 py-3 text-center">{shortDate(item.date)}</th>)}
              <th scope="col" className="px-4 py-3 text-center">Rate</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} className="border-t border-my-line">
                <th scope="row" className="px-4 py-2.5 text-left font-semibold"><span className="flex items-center gap-3 whitespace-nowrap"><span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>{person.name}</span></th>
                {shown.map((item) => <td key={item.id} className="px-2 py-2.5"><Cell mark={item.marks[person.id]} /></td>)}
                <td className="px-4 py-2.5 text-center font-semibold tabular-nums">{percent(person)}</td>
              </tr>
            ))}
            <tr className="border-t border-my-line bg-my-sand font-semibold">
              <th scope="row" className="px-4 py-3 text-left">Present</th>
              {shown.map((item) => <td key={item.id} className="px-2 py-3 text-center tabular-nums">{countMarks(attendeesOn(people, item.date).map((person) => person.id), item.marks).present}</td>)}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
