// Which columns People can export, and the two file formats. Pure: no database here.
import JSZip from "jszip";
import type { PersonFieldRecord } from "./people-types.ts";

export type ExportColumn = { key: string; label: string; ticked: boolean };
export type ExportFormat = "csv" | "xlsx";

// Ticked by default: only what the list already shows. Everything personal is a deliberate choice.
const BUILT_IN: ExportColumn[] = [
  ["firstName", "First name", true],
  ["lastName", "Last name", true],
  ["status", "Status", true],
  ["teams", "Teams", true],
  ["phone", "Phone", false],
  ["email", "Email", false],
  ["gender", "Gender", false],
  ["birthdate", "Birthday", false],
  ["baptismStatus", "Baptism", false],
  ["baptismDate", "Baptism date", false],
  ["notes", "Notes", false],
].map(([key, label, ticked]) => ({ key: key as string, label: label as string, ticked: ticked as boolean }));

export function exportColumns(fields: PersonFieldRecord[]): ExportColumn[] {
  return [...BUILT_IN, ...fields.map((field) => ({ key: field.id, label: field.name, ticked: false }))];
}

export function parseExportRequest(body: unknown, available: ExportColumn[]) {
  const input = (body ?? {}) as { columns?: unknown; format?: unknown };
  if (input.format !== "csv" && input.format !== "xlsx") return { ok: false as const, error: "Choose CSV or Excel." };
  const wanted = Array.isArray(input.columns) ? new Set(input.columns) : new Set();
  const columns = available.filter((column) => wanted.has(column.key));
  if (columns.length === 0 || columns.length !== wanted.size) return { ok: false as const, error: "Choose columns to export." };
  return { ok: true as const, data: { columns, format: input.format as ExportFormat } };
}

// A leading =, @, tab or return (or + and - on anything but a number) would run as a formula in a spreadsheet.
const isFormula = (value: string) => /^[=@\t\r]/.test(value) || (/^[+-]/.test(value) && !/^[+-][\d\s().-]*$/.test(value));

export function toCsv(rows: string[][]) {
  const cell = (value: string) => {
    const safe = isFormula(value) ? `'${value}` : value;
    return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  // The byte order mark makes Excel read accented names correctly.
  return `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}

const escapeXml = (value: string) =>
  value.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function columnName(index: number): string {
  return index < 26 ? String.fromCharCode(65 + index) : columnName(Math.floor(index / 26) - 1) + columnName(index % 26);
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const OFFICE = "http://schemas.openxmlformats.org/officeDocument/2006";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const SHEET = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

// A one-sheet workbook with every cell as plain text.
export async function toXlsx(rows: string[][]) {
  const data = rows
    .map((row, r) => `<row r="${r + 1}">${row.map((value, c) => `<c r="${columnName(c)}${r + 1}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`).join("")}</row>`)
    .join("");
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/></Types>`);
  zip.file("_rels/.rels", `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("xl/workbook.xml", `${XML}<workbook xmlns="${SHEET}" xmlns:r="${OFFICE}/relationships"><sheets><sheet name="People" sheetId="1" r:id="rId1"/></sheets></workbook>`);
  zip.file("xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`);
  zip.file("xl/worksheets/sheet1.xml", `${XML}<worksheet xmlns="${SHEET}"><sheetData>${data}</sheetData></worksheet>`);
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
