"use client";

import { Check, Download, Minus } from "lucide-react";
import { useEffect, useState } from "react";
import { HeaderButton, Problem } from "@/features/mayap/ui/parts";
import { avatar, card, field, initials, label, page, tableHead, title } from "@/features/mayap/ui/styles";
import { rate } from "./event-rules";
import type { ReportData } from "./event-types";
import { eventsUrl, shortDate } from "./parts";

function Cell({ mark }: { mark: boolean | null }) {
  return (
    <span className="flex justify-center" role="img" aria-label={mark === null ? "not counted" : mark ? "present" : "absent"}>
      {mark ? <Check className="h-5 w-5 text-my-brand" strokeWidth={2.5} aria-hidden="true" /> : mark === false ? <Minus className="h-5 w-5 text-my-ink-muted" strokeWidth={2} aria-hidden="true" /> : <span className="h-1.5 w-1.5 rounded-full bg-my-line" />}
    </span>
  );
}

export default function ReportScreen({ workspaceSlug, initial }: { workspaceSlug: string; initial: ReportData }) {
  const [data, setData] = useState(initial);
  const [length, setLength] = useState(4);
  const [problem, setProblem] = useState("");
  const { types, typeId, dates, people } = data;
  const load = async (nextType: string, nextLength: number) => {
    setLength(nextLength);
    const response = await fetch(`${eventsUrl(workspaceSlug)}/report?${new URLSearchParams({ typeId: nextType, length: String(nextLength) })}`, { cache: "no-store" }).catch(() => null);
    setProblem(response?.ok ? "" : "Could not load attendance. Try again.");
    if (response?.ok) setData((await response.json()) as ReportData);
  };
  useEffect(() => {
    let live = true;
    void fetch(`${eventsUrl(workspaceSlug)}/report?length=4`, { cache: "no-store" })
      .then(async (response) => { if (response.ok && live) setData((await response.json()) as ReportData); })
      .catch(() => {});
    return () => { live = false; };
  }, [workspaceSlug]);
  const percent = (marks: (boolean | null)[]) => {
    const value = rate(marks.map((mark) => mark ?? undefined));
    return value === null ? "" : `${value}%`;
  };

  return (
    <main className={page}>
      <div className="flex items-center justify-between gap-3">
        <h1 className={title}>Attendance</h1>
        <HeaderButton disabled label="Export" Icon={Download} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <label className={label}>Event type<select value={typeId} onChange={(event) => void load(event.target.value, length)} className={field}>{types.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className={label}>Period<select value={length} onChange={(event) => void load(typeId, Number(event.target.value))} className={field}><option value={2}>Last 2</option><option value={4}>Last 4</option></select></label>
      </div>
      <Problem text={problem} />
      {dates.length === 0 ? <p className="m-0 text-my-ink-muted">No finished events.</p> : null}

      <ul hidden={dates.length === 0} className={`${card} m-0 list-none divide-y divide-my-line p-0 @min-[640px]:hidden`}>
        {people.map((person) => (
          <li key={person.id} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <span className={`${avatar} h-10 w-10 text-sm`}>{initials(person.name)}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{person.name}</span>
            <span className="font-semibold tabular-nums">{percent(person.marks)}</span>
          </li>
        ))}
      </ul>

      <div className={`${card} relative hidden overflow-x-auto ${dates.length > 0 ? "@min-[640px]:block" : ""}`}>
        <table className="w-full border-collapse">
          <thead className={tableHead}>
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              {dates.map((item) => <th key={item.id} scope="col" className="whitespace-nowrap px-2 py-3 text-center">{shortDate(item.date)}</th>)}
              <th scope="col" className="px-4 py-3 text-center">Rate</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} className="border-t border-my-line hover:bg-my-sand">
                <th scope="row" className="px-4 py-3 text-left font-semibold"><span className="flex items-center gap-3 whitespace-nowrap"><span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>{person.name}</span></th>
                {dates.map((item, index) => <td key={item.id} className="px-2 py-3"><Cell mark={person.marks[index]} /></td>)}
                <td className="px-4 py-3 text-center font-semibold tabular-nums">{percent(person.marks)}</td>
              </tr>
            ))}
            <tr className="border-t border-my-line bg-my-sand font-semibold">
              <th scope="row" className="px-4 py-3 text-left">Present</th>
              {dates.map((item) => <td key={item.id} className="px-2 py-3 text-center tabular-nums">{item.present}</td>)}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
