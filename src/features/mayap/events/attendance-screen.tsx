"use client";

import { Check, CheckCheck, ClipboardCheck, FileText, Plus, Search, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { BackLink, BusyIcon, ConfirmDialog, Dialog, HeaderButton, LeaveQuestion, Problem, SubmitButton, Tabs, useUnsavedLinks, useUnsavedWarning } from "@/features/mayap/ui/parts";
import { showSaved } from "@/features/mayap/ui/saved";
import { avatar, btnPrimary, btnSecondary, card, chip, field, icon, initials, label, page, tableHead, title } from "@/features/mayap/ui/styles";
import { repeatable } from "@/features/mayap/ui/pending";
import { readJson } from "@/features/mayap/ui/request";
import { usePending } from "@/features/mayap/ui/use-pending";
import type { PickerSettings } from "@/lib/picker-settings";
import DetailsPanel from "./details-panel";
import type { EventDetails, SheetData, SheetPerson } from "./event-types";
import { eventsUrl, send, shortDate, typeTone } from "./parts";

export default function AttendanceScreen({ workspaceSlug, initial, picker }: { workspaceSlug: string; initial: SheetData | null; picker: PickerSettings | null }) {
  const back = `/w/${encodeURIComponent(workspaceSlug)}/events`;
  if (initial) return <Take key={initial.id} initial={initial} picker={picker} back={back} url={`${eventsUrl(workspaceSlug)}/${initial.id}`} />;
  return (
    <main className={page}>
      <BackLink label="Events" href={back} />
      <h1 className={`${title} !whitespace-normal`}>Event not found</h1>
    </main>
  );
}

type Mark = boolean | null;
const VIEWS = [{ id: "attendance", name: "Attendance", Icon: ClipboardCheck }, { id: "details", name: "Details", Icon: FileText }] as const;
const word = (mark: Mark) => (mark === null ? "unmarked" : mark ? "present" : "absent");

function Take({ initial, picker, back, url }: { initial: SheetData; picker: PickerSettings | null; back: string; url: string }) {
  const router = useRouter();
  const { run, pending } = usePending();
  const [moving, startMove] = useTransition();
  // Which button is taking the person off this page. It stays busy until the next page is there.
  const [pressed, setPressed] = useState("");
  const going = pending("go") || moving;
  const go = (button: string, work: () => Promise<void>) => {
    if (going) return;
    setPressed(button);
    void run("go", work);
  };
  const [sheet, setSheet] = useState(initial);
  const [team, setTeam] = useState("");
  const [query, setQuery] = useState("");
  const [visitor, setVisitor] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [problem, setProblem] = useState("");
  // Before the day there is nobody to mark yet, so the page opens on Details.
  const [view, setView] = useState<"attendance" | "details">(initial.future ? "details" : "attendance");
  // What was typed and not saved yet; null means nothing.
  const [draft, setDraft] = useState<EventDetails | null>(null);
  const [saving, setSaving] = useState(false);
  const [detailsProblem, setDetailsProblem] = useState("");
  // Where a tapped link was going while Details had something unsaved.
  const [leaving, setLeaving] = useState("");
  // Saves for one person run one after another, so their last tap is the one kept; different people save side by side.
  const queues = useRef(new Map<string, Promise<void>>());
  const everyone = useRef(Promise.resolve());
  // What the server last accepted, shown again when a save fails.
  const kept = useRef(new Map(initial.people.map((person) => [person.id, person.present])));
  const failed = useRef(new Set<string>());

  const { people, finished } = sheet;
  const present = people.filter((person) => person.present === true).length;
  const absent = people.filter((person) => person.present === false).length;
  const unmarked = people.length - present - absent;
  const wanted = query.trim().toLowerCase();
  const shown = people.filter((person) => (!team || person.teamIds.includes(team)) && person.name.toLowerCase().includes(wanted));

  const settled = () => Promise.all([everyone.current, ...queues.current.values()]).then(() => {});
  const reload = async () => {
    await settled();
    const next = await readJson<SheetData>(url);
    if (!next) return;
    kept.current = new Map(next.people.map((person) => [person.id, person.present]));
    setSheet(next);
  };
  // The browser's Back button can bring the page up with old marks, so ask again on arrival.
  useEffect(() => {
    let live = true;
    void fetch(url, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const next = (await response.json()) as SheetData;
        // A tap made while this was loading is newer than what came back.
        if (!live || queues.current.size > 0) return;
        kept.current = new Map(next.people.map((person) => [person.id, person.present]));
        setSheet(next);
      })
      .catch(() => {});
    return () => { live = false; };
  }, [url]);
  const save = async (ids: string[], value: Mark, body: object) => {
    const error = await send("save the mark", `${url}/marks`, "POST", body);
    for (const id of ids) {
      if (error) {
        failed.current.add(id);
        set(new Set([id]), kept.current.get(id) ?? null);
      } else {
        failed.current.delete(id);
        kept.current.set(id, value);
      }
    }
    if (error) setProblem(error);
    else if (failed.current.size === 0) setProblem("");
  };
  const set = (ids: ReadonlySet<string>, value: Mark) => setSheet((now) => ({ ...now, people: now.people.map((person) => (ids.has(person.id) ? { ...person, present: value } : person)) }));
  const mark = (person: SheetPerson, value: Mark) => {
    if (value === null && finished) return;
    set(new Set([person.id]), value);
    const before = queues.current.get(person.id) ?? everyone.current;
    queues.current.set(person.id, before.then(() => save([person.id], value, { personId: person.id, present: value })));
  };
  // One big target on phones: unmarked, then present, then absent. A finished event has no unmarked.
  const next = (value: Mark): Mark => (value === null ? true : value ? false : finished ? true : null);
  const markAll = () => {
    const ids = shown.filter((person) => person.present === null).map((person) => person.id);
    if (ids.length === 0) return;
    set(new Set(ids), true);
    const before = settled();
    everyone.current = before.then(() => save(ids, true, { all: true, personIds: ids }));
    queues.current.clear();
  };
  useUnsavedWarning(draft !== null);
  useUnsavedLinks(draft !== null, setLeaving);
  const saveDetails = async () => {
    if (!draft || saving) return;
    setSaving(true);
    const error = await send("save the details", `${url}/details`, "PATCH", draft);
    setDetailsProblem(error);
    if (!error) {
      showSaved();
      setSheet((now) => ({ ...now, ...draft, title: draft.title.trim().replace(/\s+/g, " "), details: draft.details.trim() }));
      setDraft(null);
    }
    setSaving(false);
  };
  const leave = async (to = "") => {
    if (draft && !to) {
      setFinishing(false);
      return setLeaving(back);
    }
    await settled();
    startMove(() => {
      router.push(to || back);
      router.refresh();
    });
  };
  const finish = async () => {
    await settled();
    if (failed.current.size > 0) throw new Error("Some marks were not saved. Tap them again, then press Done.");
    const error = await send("mark the event as done", `${url}/done`, "POST");
    if (error) throw new Error(error);
    showSaved("Marked as done");
    if (draft) void reload();
    await leave();
  };
  const done = () => (finished ? go("done", () => leave()) : unmarked > 0 ? setFinishing(true) : go("done", () => finish().catch((failure: Error) => setProblem(failure.message))));

  const dots = (person: SheetPerson) => (
    <span className="inline-flex gap-1.5" role="img" aria-label={`Present ${person.lastTwo.filter(Boolean).length} of the last ${person.lastTwo.length}`}>
      {person.lastTwo.map((was, index) => <span key={index} className={`h-2.5 w-2.5 rounded-full border-2 ${was ? "border-my-brand bg-my-brand" : "border-my-field-border"}`} />)}
    </span>
  );
  const segment = (person: SheetPerson, value: boolean, label: string, Icon: typeof Check, on: string) => (
    <button type="button" aria-pressed={person.present === value} onClick={() => mark(person, person.present === value ? null : value)} className={`inline-flex min-h-11 items-center gap-1.5 border px-3 font-semibold first:rounded-l-[10px] last:rounded-r-[10px] ${person.present === value ? on : "border-my-line bg-my-card text-my-ink-mid hover:bg-my-sand"}`}>
      <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />{label}
    </button>
  );

  return (
    <main className={`${page} pb-28 sm:pb-8`}>
      <BackLink label="Events" href={back} busy={going && pressed === "back"} onClick={(event) => { event.preventDefault(); go("back", () => leave()); }} />
      {/* The title keeps room for its longest word. When space runs out the tabs become icons, then Done, then both go below. */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full flex-1 flex-wrap max-sm:basis-full items-center gap-x-3 gap-y-1">
          <h1 className={`${title} !whitespace-normal !break-words`}>{sheet.title || sheet.type}</h1>
          <span className={`${chip} shrink-0 ${typeTone(sheet.type)}`}>{sheet.title ? `${sheet.type}, ` : ""}{shortDate(sheet.date)}</span>
        </div>
        <div role="tablist" aria-label="Event" className={`${card} flex shrink-0 gap-1 p-1 max-sm:w-full`}>
          {VIEWS.map(({ id, name, Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} title={name} onClick={() => setView(id)} className={`inline-flex min-h-11 items-center justify-center rounded-[10px] px-4 font-semibold max-sm:flex-1 sm:@max-[599px]:w-11 sm:@max-[599px]:px-0 ${view === id ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand"}`}><Icon className="hidden h-5 w-5 sm:@max-[599px]:block" strokeWidth={1.75} aria-hidden="true" /><span className="sm:@max-[599px]:sr-only">{name}</span></button>
          ))}
        </div>
        {view === "details" || sheet.future ? null : <HeaderButton primary phone={false} label="Done" Icon={Check} busy={going && pressed === "done"} disabled={going} onClick={done} />}
      </div>
      {view === "details" ? <DetailsPanel sheet={sheet} picker={picker} value={draft ?? sheet} changed={draft !== null} busy={saving} problem={detailsProblem} onChange={({ title, details, files }) => setDraft({ title, details, files })} onSave={() => void saveDetails()} />
      : sheet.future ? <p className="m-0">Attendance opens on {shortDate(sheet.date)}.</p>
      : <>
      <div className="flex flex-wrap gap-3" role="status">
        <span className={`${chip} min-h-7 bg-my-success-wash px-2.5 !text-sm text-my-success`}>{present} present</span>
        <span className={`${chip} min-h-7 bg-my-danger-wash px-2.5 !text-sm text-my-danger`}>{absent} absent</span>
        <span className={`${chip} min-h-7 bg-my-sand px-2.5 !text-sm text-my-ink-mid`}>{unmarked} unmarked</span>
      </div>
      <Problem text={problem} />
      <div className="flex items-center gap-3">
        <label className="relative block min-w-0 flex-1">
          <span className="sr-only">Search people</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
          <input type="search" value={query} onChange={(change) => setQuery(change.target.value)} placeholder="Search people" className={`${field} pl-11`} />
        </label>
        <span className="ml-auto flex shrink-0 gap-3">
          <HeaderButton phone={false} label="Mark all present" Icon={CheckCheck} onClick={markAll} />
          <HeaderButton label="Add visitor" Icon={UserPlus} onClick={() => setVisitor(true)} />
        </span>
      </div>
      <Tabs label="Teams" items={[{ id: "", name: "All" }, ...sheet.teams]} value={team} onChange={setTeam} />

      <ul className={`${card} m-0 list-none divide-y divide-my-line overflow-hidden p-0 @min-[720px]:hidden`}>
        {shown.map((person) => (
          <li key={person.id}>
            {/* One big target: a tap moves from unmarked to present to absent. */}
            <button type="button" onClick={() => mark(person, next(person.present))} aria-label={`${person.name}: ${word(person.present)}`} className={`flex min-h-[76px] w-full items-center gap-3 px-4 py-2 text-left ${person.present ? "bg-my-brand-tint" : ""}`}>
              <span className={`${avatar} h-10 w-10 text-sm`}>{initials(person.name)}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-semibold">{person.name}</span>
                <span className="flex items-center gap-2 text-sm text-my-ink-muted">{person.team || "No team"}{dots(person)}</span>
              </span>
              <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${person.present === true ? "bg-my-brand text-my-on-brand" : person.present === false ? "bg-my-danger-wash text-my-danger" : "border-2 border-my-field-border"}`}>
                {person.present === true ? <Check className="h-6 w-6" strokeWidth={2} aria-hidden="true" /> : person.present === false ? <X className="h-6 w-6" strokeWidth={2} aria-hidden="true" /> : null}
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 ? <li className="px-4 py-6 text-my-ink-muted">No people.</li> : null}
      </ul>

      <div className={`${card} relative hidden overflow-hidden @min-[720px]:block`}>
        <table className="w-full border-collapse">
          <thead className={tableHead}>
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Name</th>
              <th scope="col" className="px-4 py-3 text-center">Team</th>
              <th scope="col" className="px-4 py-3 text-center">Last 2</th>
              <th scope="col" className="px-4 py-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((person) => (
              <tr key={person.id} className="border-t border-my-line hover:bg-my-sand">
                <td className="px-4 py-3"><span className="flex items-center gap-3 font-semibold"><span className={`${avatar} h-9 w-9 text-sm`}>{initials(person.name)}</span>{person.name}</span></td>
                <td className="px-4 py-3 text-center text-my-ink-mid">{person.team || "No team"}</td>
                <td className="px-4 py-3 text-center">{dots(person)}</td>
                <td className="px-4 py-3">
                  <span className="flex justify-center">
                    {segment(person, true, "Present", Check, "border-my-brand bg-my-brand text-my-on-brand")}
                    {segment(person, false, "Absent", X, "border-my-danger-wash bg-my-danger-wash text-my-danger")}
                  </span>
                </td>
              </tr>
            ))}
            {shown.length === 0 ? <tr><td colSpan={4} className="px-4 py-6 text-my-ink-muted">No people.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(65px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-my-line bg-my-card px-4 py-3 sm:hidden">
        <span className="flex-1 text-lg font-semibold tabular-nums">{present}<span className="font-normal text-my-ink-muted"> of {people.length}</span></span>
        <button type="button" onClick={markAll} aria-label="Mark all present" className={`${btnSecondary} w-12 !px-0`}><CheckCheck className={icon} strokeWidth={1.75} aria-hidden="true" /></button>
        <button type="button" disabled={going} aria-busy={going && pressed === "done"} onClick={done} className={btnPrimary}><BusyIcon busy={going && pressed === "done"} Icon={Check} strokeWidth={2} />Done</button>
      </div>
      </>}
      {leaving ? (
        <LeaveQuestion busy={going} onStay={() => setLeaving("")} onLeave={() => go("leave", () => leave(leaving))} />
      ) : null}
      {visitor ? <AddVisitor url={url} teams={sheet.teams} onClose={() => setVisitor(false)} onAdded={async () => { await reload(); setVisitor(false); }} /> : null}
      {finishing ? (
        <ConfirmDialog heading="Mark as done?" label="Done" busy={moving} onConfirm={finish} onClose={() => setFinishing(false)}>
          <p className="m-0">{unmarked} unmarked will be counted absent.</p>
        </ConfirmDialog>
      ) : null}
    </main>
  );
}

function AddVisitor({ url, teams, onClose, onAdded }: { url: string; teams: SheetData["teams"]; onClose: () => void; onAdded: () => Promise<void> }) {
  const [withId] = useState(repeatable);
  const [firstName, setFirst] = useState("");
  const [lastName, setLast] = useState("");
  const [teamId, setTeam] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const add = async () => {
    if (busy || !firstName.trim()) return;
    setBusy(true);
    setProblem("");
    const error = await send("add the visitor", `${url}/visitors`, "POST", withId({ firstName, lastName, teamId: teamId || null }));
    if (error) {
      setBusy(false);
      return setProblem(error);
    }
    // Still busy until the list shows them.
    await onAdded();
    showSaved("Visitor added");
  };
  return (
    <Dialog heading="Add visitor" busy={busy} dirty={Boolean(firstName || lastName || teamId)} onClose={onClose} onSubmit={() => void add()} submit={<SubmitButton label="Add" Icon={Plus} busy={busy} disabled={!firstName.trim()} />}>
      <Problem text={problem} />
      <label className={label}>First name<input type="text" required maxLength={80} value={firstName} onChange={(event) => setFirst(event.target.value)} className={field} /></label>
      <label className={label}>Last name<input type="text" maxLength={80} value={lastName} onChange={(event) => setLast(event.target.value)} className={field} /></label>
      <label className={label}>Team<select value={teamId} onChange={(event) => setTeam(event.target.value)} className={field}><option value="">No team</option>{teams.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    </Dialog>
  );
}
