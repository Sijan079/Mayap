"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, Problem, SubmitButton } from "@/features/mayap/ui/parts";
import { people } from "@/features/mayap/ui/styles";
import type { ExportColumn, ExportFormat } from "./person-export";

export default function ExportDialog({ workspaceSlug, query, count, onClose }: { workspaceSlug: string; query: string; count: number; onClose: () => void }) {
  const [columns, setColumns] = useState<ExportColumn[]>([]);
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/mayap/people/export`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("load failed");
        return response.json() as Promise<{ columns: ExportColumn[] }>;
      })
      .then((body) => setColumns(body.columns))
      .catch((failure: Error) => {
        if (failure.name !== "AbortError") setError("Could not load the columns.");
      });
    return () => controller.abort();
  }, [url]);

  const toggle = (key: string) => setColumns((current) => current.map((column) => (column.key === key ? { ...column, ticked: !column.ticked } : column)));
  const chosen = columns.filter((column) => column.ticked).map((column) => column.key);

  async function download() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${url}?${query}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ columns: chosen, format }) });
      if (!response.ok) throw new Error(((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? "Could not export.");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await response.blob());
      link.download = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? `people.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not export.");
      setSaving(false);
    }
  }

  return (
    <Dialog heading={`Export ${people(count)}`} busy={saving} onClose={onClose} onSubmit={() => void download()} submit={<SubmitButton label="Export" Icon={Download} busy={saving} disabled={chosen.length === 0 || count === 0} />}>
      <fieldset className="m-0 grid min-w-0 grid-cols-1 gap-x-4 border-0 p-0 min-[420px]:grid-cols-2">
        <legend className="sr-only">Columns</legend>
        {columns.map((column) => (
          <label key={column.key} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={column.ticked} onChange={() => toggle(column.key)} className="h-5 w-5 shrink-0 accent-my-brand" />
            <span className="min-w-0 truncate">{column.label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="m-0 flex gap-2 border-0 p-0">
        <legend className="sr-only">Format</legend>
        {(["csv", "xlsx"] as const).map((value) => (
          <label key={value} className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 font-semibold has-focus-visible:outline-2 ${format === value ? "bg-my-brand-tint text-my-brand" : "border border-my-field-border text-my-ink-mid hover:bg-my-sand"}`}>
            <input type="radio" name="format" checked={format === value} onChange={() => setFormat(value)} className="sr-only" />
            {value === "csv" ? "CSV" : "Excel"}
          </label>
        ))}
      </fieldset>
      <Problem text={error} />
    </Dialog>
  );
}
