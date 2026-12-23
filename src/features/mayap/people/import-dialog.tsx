"use client";

import { ArrowLeft, ArrowRight, Check, Download, Loader2, Upload, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { btnGhost, btnPrimary, btnSecondary, field as control } from "@/features/mayap/ui/styles";
import { fieldsUrl } from "./field-editor";
import { toCsv } from "./person-export";
import { FIELD_TYPES, FIELD_TYPE_LABELS, type FieldType } from "./person-fields";
import { guessColumns, IMPORT_TARGETS, MAX_IMPORT_COLUMNS, MAX_IMPORT_ROWS, type ImportColumn, type ImportDuplicate, type ImportProblem } from "./person-import";
import { decodeText, parseCsv, parseXlsx } from "./person-import-file";
import type { PersonFieldRecord } from "./people-types";

const icon = "h-[18px] w-[18px]";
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
    if (!file) return;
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
      setError(failure instanceof Error ? failure.message : "Could not read that file.");
    }
  }

  async function send(dryRun: boolean, anyway = addAnyway) {
    if (!sheet || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people/import`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ headers: sheet.headers, rows: sheet.rows, columns, dayFirst, addAnyway: anyway, dryRun }),
      });
      const body = (await response.json().catch(() => null)) as (Preview & { error?: string }) | null;
      if (!response.ok || !body) throw new Error(body?.error ?? "Could not import.");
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
      setError(failure instanceof Error ? failure.message : "Could not import.");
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
  const spinner = <Loader2 className={`${icon} animate-spin`} aria-hidden="true" />;
  const spin = (element: React.ReactNode) => (busy ? spinner : element);
  const cancel = <button type="button" onClick={onClose} className={btnSecondary}><X className={icon} strokeWidth={1.75} aria-hidden="true" />Cancel</button>;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="import-title" className="flex max-h-[92dvh] w-full max-w-[640px] flex-col gap-6 overflow-y-auto rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:p-8 sm:shadow-my-popover">
        <div className="flex flex-col gap-2">
          <h2 id="import-title" className="m-0 text-[22px] font-bold leading-7">Import people</h2>
          <ol className="m-0 flex list-none gap-4 p-0 text-sm">
            {STEPS.map((label, index) => (
              <li key={label} aria-current={index === step ? "step" : undefined} className={index === step ? "font-bold text-my-brand" : "text-my-ink-muted"}>{index + 1} {label}</li>
            ))}
          </ol>
        </div>

        {step === 0 ? (
          <label
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); void choose(event.dataTransfer.files[0]); }}
            className="flex cursor-pointer flex-col items-center gap-2 rounded-[14px] border-2 border-dashed border-my-field-border px-4 py-10 text-center has-focus-visible:outline-2"
          >
            <Upload className="h-6 w-6 text-my-brand" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-semibold">Choose a file</span>
            <span className="text-sm text-my-ink-muted">XLSX or CSV</span>
            <input type="file" accept=".xlsx,.csv,.txt" className="sr-only" onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }} />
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
              <label className="flex flex-col gap-2 font-semibold">A date like 3/4/2020 means
                <select value={dayFirst ? "day" : "month"} onChange={(event) => setDayFirst(event.target.value === "day")} className={`${control} font-normal`}>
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
                    <input aria-label={`Row ${item.row} ${item.label}`} value={sheet.rows[item.row - 2]?.[item.column] ?? ""} onChange={(event) => setCell(item.row, item.column, event.target.value)} className={control} />
                  </li>
                ))}
              </ul>
            ) : null}
            {preview.duplicates.length ? (
              <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
                <legend className="p-0 font-semibold text-my-ink-mid">Duplicates · tick to add anyway</legend>
                {preview.duplicates.slice(0, 100).map((item) => (
                  <label key={item.row} className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input type="checkbox" checked={addAnyway.includes(item.row)} onChange={() => { const next = addAnyway.includes(item.row) ? addAnyway.filter((row) => row !== item.row) : [...addAnyway, item.row]; setAddAnyway(next); void send(true, next); }} className="h-5 w-5 shrink-0 accent-my-brand" />
                    <span className="min-w-0">Row {item.row} · {item.name} <span className="text-sm text-my-ink-muted">{item.reason}</span></span>
                  </label>
                ))}
              </fieldset>
            ) : null}
          </>
        ) : null}

        {step === 3 && preview ? (
          <p className="m-0 text-lg font-semibold">{preview.added} {preview.added === 1 ? "person" : "people"} added{skipped.length ? ` · ${skipped.length} skipped` : ""}</p>
        ) : null}

        {error ? <p role="alert" className="m-0 font-semibold text-my-danger">{error}</p> : null}

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          {step === 0 ? (
            <>
              <button type="button" onClick={() => save("people-template.csv", [[...IMPORT_TARGETS.filter(([key]) => key !== "name").map(([, label]) => label), ...fields.map((item) => item.name)]])} className={`${btnGhost} mr-auto px-3`}><Download className={icon} strokeWidth={1.75} aria-hidden="true" />Template</button>
              {cancel}
            </>
          ) : null}
          {step === 1 ? (
            <>
              <button type="button" onClick={() => setStep(0)} aria-label="Back" className={`${btnGhost} mr-auto px-3 max-[479px]:w-11 max-[479px]:px-0`}><ArrowLeft className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="max-[479px]:sr-only">Back</span></button>
              {cancel}
              <button type="button" disabled={busy} onClick={() => void send(true)} className={btnPrimary}>{spin(<ArrowRight className={icon} strokeWidth={1.75} aria-hidden="true" />)}Continue</button>
            </>
          ) : null}
          {step === 2 && preview ? (
            <>
              <button type="button" onClick={() => setStep(1)} aria-label="Back" className={`${btnGhost} mr-auto px-3 max-[479px]:w-11 max-[479px]:px-0`}><ArrowLeft className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="max-[479px]:sr-only">Back</span></button>
              {cancel}
              {edited ? (
                <button type="button" disabled={busy} onClick={() => void send(true)} className={btnPrimary}>{spin(<Check className={icon} strokeWidth={2} aria-hidden="true" />)}Recheck</button>
              ) : (
                <button type="button" disabled={busy || preview.ready === 0} onClick={() => void send(false)} className={btnPrimary}>{spin(<Upload className={icon} strokeWidth={1.75} aria-hidden="true" />)}Import {preview.ready}</button>
              )}
            </>
          ) : null}
          {step === 3 ? (
            <>
              {skipped.length && sheet ? <button type="button" onClick={() => save("people-skipped.csv", [[...sheet.headers, "Reason"], ...skipped])} className={btnSecondary}><Download className={icon} strokeWidth={1.75} aria-hidden="true" />Skipped rows</button> : null}
              <button type="button" onClick={onClose} className={btnPrimary}><Users className={icon} strokeWidth={1.75} aria-hidden="true" />View people</button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
