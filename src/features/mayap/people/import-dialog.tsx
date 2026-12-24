"use client";

import { ArrowRight, Check, ChevronLeft, Download, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { BusyIcon, Dialog, Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { jsonBody, request } from "@/features/mayap/ui/request";
import { btnGhost, field as control, icon, label as labelStyle, people } from "@/features/mayap/ui/styles";
import { fieldsUrl } from "./field-editor";
import { toCsv } from "./person-export";
import { FIELD_TYPES, FIELD_TYPE_LABELS, type FieldType } from "./person-fields";
import { guessColumns, IMPORT_TARGETS, MAX_IMPORT_COLUMNS, MAX_IMPORT_ROWS, type ImportColumn, type ImportDuplicate, type ImportProblem } from "./person-import";
import { decodeText, parseCsv, parseXlsx } from "./person-import-file";
import type { PersonFieldRecord } from "./people-types";

const MAX_FILE = 5 * 1024 * 1024;
const STEPS = ["Upload", "Match", "Check", "Done"];
type Sheet = { name: string; headers: string[]; rows: string[][] };
type Preview = { ready: number; added: number; problems: ImportProblem[]; duplicates: ImportDuplicate[] };

function save(name: string, rows: string[][]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default function ImportDialog({ workspaceSlug, onClose, onImported }: { workspaceSlug: string; onClose: () => void; onImported: () => void }) {
  const [step, setStep] = useState(0);
  const [fields, setFields] = useState<PersonFieldRecord[]>([]);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [columns, setColumns] = useState<ImportColumn[]>([]);
  const [dayFirst, setDayFirst] = useState(false);
  const [addAnyway, setAddAnyway] = useState<number[]>([]);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [skipped, setSkipped] = useState<string[][]>([]);
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(fieldsUrl(workspaceSlug), { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<{ fields: PersonFieldRecord[] }>) : null))
      .then((body) => { if (body) setFields(body.fields); })
      .catch(() => {});
    return () => controller.abort();
  }, [workspaceSlug]);

  async function choose(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      if (file.size > MAX_FILE) throw new Error("Use a file under 5 MB.");
      const excel = /\.xlsx$/i.test(file.name);
      if (!excel && !/\.(csv|txt)$/i.test(file.name)) throw new Error("Choose an XLSX or CSV file.");
      const [headers, ...rows] = excel ? await parseXlsx(await file.arrayBuffer()) : parseCsv(decodeText(await file.arrayBuffer()));
      if (!headers || rows.length === 0) throw new Error("That file has no rows.");
      if (rows.length > MAX_IMPORT_ROWS) throw new Error(`Import up to ${MAX_IMPORT_ROWS} rows at a time.`);
      if (headers.length > MAX_IMPORT_COLUMNS) throw new Error(`Use up to ${MAX_IMPORT_COLUMNS} columns.`);
      const width = headers.length;
      setSheet({ name: file.name, headers, rows: rows.map((row) => Array.from({ length: width }, (_, at) => row[at] ?? "")) });
      setColumns(guessColumns(headers, fields).map((to) => ({ to })));
      setAddAnyway([]);
      setStep(1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not read that file. Save it as XLSX or CSV and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function send(dryRun: boolean, anyway = addAnyway) {
    if (!sheet || busy) return;
    setBusy(true);
    setError("");
    try {
      const url = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people/import`;
      const response = await request(dryRun ? "check the file" : "import", url, jsonBody("POST", { headers: sheet.headers, rows: sheet.rows, columns, dayFirst, addAnyway: anyway, dryRun }));
      const body = (await response.json()) as Preview;
      setPreview(body);
      setEdited(false);
      if (dryRun) setStep(2);
      else {
        const reasons = new Map<number, string>();
        for (const item of body.problems) reasons.set(item.row, `${item.label}: ${item.reason}`);
        for (const item of body.duplicates) if (!anyway.includes(item.row)) reasons.set(item.row, item.reason);
        setSkipped([...reasons].sort(([a], [b]) => a - b).map(([row, reason]) => [...sheet.rows[row - 2], reason]));
        setStep(3);
        onImported();
      }
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const setColumn = (at: number, patch: Partial<ImportColumn>) => setColumns((current) => current.map((column, index) => (index === at ? { ...column, ...patch } : column)));
  const setCell = (row: number, at: number, value: string) => {
    setSheet((current) => current && { ...current, rows: current.rows.map((cells, index) => (index === row - 2 ? cells.map((cell, i) => (i === at ? value : cell)) : cells)) });
    setEdited(true);
  };
  const slashDates = sheet?.rows.some((row) => row.some((cell) => /^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}$/.test(cell.trim())));
  const filled = sheet?.rows.filter((row) => row.some((cell) => cell.trim())).length ?? 0;
  const ghost = `${btnGhost} px-3`;
  const template = [[...IMPORT_TARGETS.filter(([key]) => key !== "name").map(([, label]) => label), ...fields.map((item) => item.name)]];
  const start =
    step === 0 ? <button type="button" onClick={() => save("people-template.csv", template)} className={ghost}><Download className={icon} strokeWidth={1.75} aria-hidden="true" />Template</button>
    : step < 3 ? <button type="button" disabled={busy} onClick={() => setStep(step - 1)} aria-label="Back" title="Back" className={`${ghost} max-[479px]:w-12 max-[479px]:px-0`}><ChevronLeft className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="max-[479px]:sr-only">Back</span></button>
    : skipped.length && sheet ? <button type="button" onClick={() => save("people-skipped.csv", [[...sheet.headers, "Reason"], ...skipped])} className={ghost}><Download className={icon} strokeWidth={1.75} aria-hidden="true" />Skipped rows</button>
    : null;
  // Every step has its own button, so pressing Enter in a cell never imports.
  const submit =
    step === 1 ? <SubmitButton label="Continue" Icon={ArrowRight} busy={busy} onClick={() => void send(true)} />
    : step === 2 && edited ? <SubmitButton label="Recheck" busy={busy} onClick={() => void send(true)} />
    : step === 2 ? <SubmitButton label={`Import ${preview?.ready ?? 0}`} Icon={Upload} busy={busy} disabled={!preview?.ready} onClick={() => void send(false)} />
    : step === 3 ? <SubmitButton label="Done" onClick={onClose} />
    : null;

  return (
    <Dialog wide heading="Import people" busy={busy} dirty={step === 1 || step === 2} onClose={onClose} close={step === 3 ? null : "Cancel"} start={start} submit={submit}>
        <ol className="-mt-4 m-0 flex list-none gap-4 p-0 text-sm">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined} className={index === step ? "font-bold text-my-brand" : "text-my-ink-muted"}>{index + 1} {label}</li>
          ))}
        </ol>

      {step === 0 ? (
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { event.preventDefault(); void choose(event.dataTransfer.files[0]); }}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-[14px] border-2 border-dashed border-my-field-border px-4 py-10 text-center has-focus-visible:outline-2"
        >
          <BusyIcon busy={busy} Icon={Upload} className="h-6 w-6 text-my-brand" />
          <span className="font-semibold">Choose a file</span>
          <span className="text-sm text-my-ink-muted">XLSX or CSV</span>
          <input type="file" disabled={busy} accept=".xlsx,.csv,.txt" className="sr-only" onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }} />
        </label>
      ) : null}

      {step === 1 && sheet ? (
        <>
          <p className="m-0 text-my-ink-mid">{sheet.name} · {filled} {filled === 1 ? "row" : "rows"}</p>
          <ul className="m-0 flex list-none flex-col divide-y divide-my-line p-0">
            {sheet.headers.map((header, at) => (
              <li key={at} className="grid items-start gap-2 py-3 sm:grid-cols-2 sm:gap-4">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold">{header || `Column ${at + 1}`}</span>
                  <span className="truncate text-sm text-my-ink-muted">{sheet.rows.find((row) => row[at]?.trim())?.[at]}</span>
                </span>
                <span className="flex min-w-0 flex-col gap-2">
                  <select aria-label={`Field for ${header}`} value={columns[at]?.to ?? ""} onChange={(event) => setColumn(at, { to: event.target.value, name: event.target.value === "new" ? header.slice(0, 40) : undefined, type: event.target.value === "new" ? "TEXT" : undefined })} className={control}>
                    <option value="">Skip</option>
                    {IMPORT_TARGETS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    {fields.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    <option value="new">Create field</option>
                  </select>
                  {columns[at]?.to === "new" ? (
                    <span className="flex gap-2">
                      <input aria-label="New field name" maxLength={40} value={columns[at].name ?? ""} onChange={(event) => setColumn(at, { name: event.target.value })} className={`${control} min-w-0 flex-1`} />
                      <span className="w-32 shrink-0"><select aria-label="New field type" value={columns[at].type} onChange={(event) => setColumn(at, { type: event.target.value as FieldType })} className={control}>
                        {FIELD_TYPES.map((value) => <option key={value} value={value}>{FIELD_TYPE_LABELS[value]}</option>)}
                      </select></span>
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
          {slashDates ? (
            <label className={labelStyle}>A date like 3/4/2020 means
              <select value={dayFirst ? "day" : "month"} onChange={(event) => setDayFirst(event.target.value === "day")} className={control}>
                <option value="month">March 4</option><option value="day">3 April</option>
              </select>
            </label>
          ) : null}
        </>
      ) : null}

      {step === 2 && preview && sheet ? (
        <>
          <p className="m-0 font-semibold">{preview.ready} ready{preview.problems.length ? ` · ${new Set(preview.problems.map((item) => item.row)).size} to fix` : ""}{preview.duplicates.length ? ` · ${preview.duplicates.length} duplicate` : ""}</p>
          {preview.problems.length ? (
            <ul className="m-0 flex list-none flex-col divide-y divide-my-line p-0">
              {preview.problems.slice(0, 50).map((item) => (
                <li key={`${item.row}-${item.column}`} className="grid gap-2 py-3 sm:grid-cols-2 sm:items-center sm:gap-4">
                  <span className="flex flex-col"><span className="font-semibold">Row {item.row} · {item.label}</span><span className="text-sm text-my-danger">{item.reason}</span></span>
                  <input aria-label={`Row ${item.row} ${item.label}`} disabled={busy} value={sheet.rows[item.row - 2]?.[item.column] ?? ""} onChange={(event) => setCell(item.row, item.column, event.target.value)} className={control} />
                </li>
              ))}
            </ul>
          ) : null}
          {preview.duplicates.length ? (
            <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
              <legend className="p-0 font-semibold text-my-ink-mid">Duplicates · tick to add anyway</legend>
              {preview.duplicates.slice(0, 100).map((item) => (
                <label key={item.row} className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="checkbox" disabled={busy} checked={addAnyway.includes(item.row)} onChange={() => { const next = addAnyway.includes(item.row) ? addAnyway.filter((row) => row !== item.row) : [...addAnyway, item.row]; setAddAnyway(next); void send(true, next); }} className="h-5 w-5 shrink-0 accent-my-brand" />
                  <span className="min-w-0">Row {item.row} · {item.name} <span className="text-sm text-my-ink-muted">{item.reason}</span></span>
                </label>
              ))}
            </fieldset>
          ) : null}
        </>
      ) : null}

      {step === 3 && preview ? (
        <p role="status" className="m-0 font-semibold">{people(preview.added)} added{skipped.length ? ` · ${skipped.length} skipped` : ""}</p>
      ) : null}

      <Problem text={error} />
    </Dialog>
  );
}
