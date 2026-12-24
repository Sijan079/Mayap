import { Paperclip, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Dialog, Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { btnGhost, btnSecondary, card, chip, field, icon, label } from "@/features/mayap/ui/styles";
import type { PickerSettings } from "@/lib/picker-settings";
import { type DriveToken, loadPicker, pickDriveFile, pickerReady } from "./drive-picker";
import { driveName, isDriveLink, MAX_FILES } from "./event-rules";
import type { EventDetails, EventFile, SheetData } from "./event-types";
import { shortDate, typeTone } from "./parts";

const onPhone = () => globalThis.matchMedia("(max-width: 639px)").matches;

// Everything here is optional. The values live in the page, so switching to Attendance and back keeps them.
export default function DetailsPanel({ sheet, picker, value, changed, busy, problem, onChange, onSave }: { sheet: SheetData; picker: PickerSettings | null; value: EventDetails; changed: boolean; busy: boolean; problem: string; onChange: (next: EventDetails) => void; onSave: () => void }) {
  const [adding, setAdding] = useState(false);
  const [driveProblem, setDriveProblem] = useState("");
  const token = useRef<DriveToken | null>(null);
  // The picker answers later, so it must add to what the form holds by then.
  const latest = useRef(value);
  useEffect(() => { latest.current = value; }, [value]);
  useEffect(() => { if (picker && onPhone()) void loadPicker().catch(() => {}); }, [picker]);
  const addFile = (file: EventFile) => {
    if (latest.current.files.some((item) => item.url === file.url)) return;
    onChange({ ...latest.current, files: [...latest.current.files, file] });
  };
  // Phones choose from Drive; pasting a link stays for bigger screens and for when Google cannot open.
  const add = () => {
    setDriveProblem("");
    if (!picker || !onPhone() || !pickerReady()) return setAdding(true);
    pickDriveFile(picker, token.current, (next) => { token.current = next; }, (result) => {
      if (!result) return;
      if ("url" in result) return addFile(result);
      setDriveProblem(`${result.problem} Paste the link instead.`);
      setAdding(true);
    });
  };
  const facts: [string, React.ReactNode][] = [
    ["Date", shortDate(sheet.date)],
    ["Type", <span key="type" className={`${chip} !text-sm ${typeTone(sheet.type)}`}>{sheet.type}</span>],
    ["Checker", sheet.checker],
    ...(sheet.future ? [] : [["Attendance", `${sheet.people.filter((person) => person.present === true).length} of ${sheet.people.length}`] as [string, React.ReactNode]]),
  ];
  return (
    <>
      <Problem text={problem} />
      <form onSubmit={(event) => { event.preventDefault(); onSave(); }} className={`${card} overflow-hidden`}>
        <div className="grid @min-[720px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex flex-col gap-6 p-4 sm:p-6">
            <label className={label}>Title<input type="text" maxLength={120} disabled={busy} value={value.title} onChange={(event) => onChange({ ...value, title: event.target.value })} className={field} /></label>
            <label className={`${label} flex-1`}>Details<textarea maxLength={10_000} disabled={busy} value={value.details} onChange={(event) => onChange({ ...value, details: event.target.value })} className={`${field} min-h-48 flex-1 resize-y py-3 leading-6`} /></label>
          </div>
          <div className="flex flex-col gap-6 border-my-line p-4 @max-[719px]:border-t sm:p-6 @min-[720px]:border-l">
            <dl className="m-0 divide-y divide-my-line border-b border-my-line">
              {facts.map(([name, fact]) => (
                <div key={name} className="flex min-h-12 items-center justify-between gap-3"><dt className="text-my-ink-muted">{name}</dt><dd className="m-0 min-w-0 truncate text-right font-semibold">{fact}</dd></div>
              ))}
            </dl>
            <div className="flex flex-col gap-3">
              <h2 className="m-0 text-base font-semibold">Files</h2>
              {value.files.length > 0 ? (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {value.files.map((file, index) => (
                    <li key={`${index}-${file.url}`} className="flex min-h-[52px] items-center gap-2 rounded-[10px] border border-my-line bg-my-sand pl-3.5 pr-1">
                      <a href={file.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 font-semibold text-my-ink"><Paperclip className={`${icon} shrink-0 text-my-brand`} strokeWidth={1.75} aria-hidden="true" /><span className="truncate">{file.name}</span></a>
                      <button type="button" disabled={busy} onClick={() => onChange({ ...value, files: value.files.filter((_, at) => at !== index) })} aria-label={`Remove ${file.name}`} title="Remove" className={`${btnGhost} w-11 shrink-0 !px-0`}><X className={icon} strokeWidth={1.75} aria-hidden="true" /></button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {value.files.length < MAX_FILES ? <button type="button" disabled={busy} onClick={add} className={btnSecondary}><Plus className={icon} strokeWidth={2} aria-hidden="true" />Add Google Drive file</button> : null}
            </div>
          </div>
        </div>
        <div className="flex justify-end border-t border-my-line px-4 py-4 sm:px-6">
          <SubmitButton label="Save" busy={busy} disabled={!changed} />
        </div>
      </form>
      {adding ? <AddFile notice={driveProblem} onClose={() => setAdding(false)} onAdd={(file) => { addFile(file); setAdding(false); }} /> : null}
    </>
  );
}

function AddFile({ notice, onClose, onAdd }: { notice: string; onClose: () => void; onAdd: (file: EventFile) => void }) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [problem, setProblem] = useState(notice);
  const add = () => {
    const link = url.trim();
    if (!isDriveLink(link)) return setProblem("Paste a Google Drive link.");
    onAdd({ url: link, name: name.trim().replace(/\s+/g, " ") || driveName(link) });
  };
  return (
    <Dialog heading="Add Google Drive file" dirty={Boolean(url || name)} onClose={onClose} onSubmit={add} submit={<SubmitButton label="Add" Icon={Plus} disabled={!url.trim()} />}>
      <Problem text={problem} />
      <label className={label}>Link<input type="text" inputMode="url" required maxLength={2000} value={url} onChange={(event) => { setUrl(event.target.value); setProblem(""); }} className={field} /></label>
      <label className={label}>Name<input type="text" maxLength={120} value={name} placeholder={isDriveLink(url.trim()) ? driveName(url.trim()) : ""} onChange={(event) => setName(event.target.value)} className={field} /></label>
    </Dialog>
  );
}
