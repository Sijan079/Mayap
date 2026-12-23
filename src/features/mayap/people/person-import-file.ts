// Reads a CSV or Excel file into rows of text. Runs in the browser; the server checks every value again.
import JSZip from "jszip";

const hasContent = (row: string[]) => row.some((cell) => cell.trim() !== "");

// Blank rows in the middle stay, so "Row 7" is row 7 in the spreadsheet.
function trimBlankRows(rows: string[][]) {
  const first = rows.findIndex(hasContent);
  return first < 0 ? [] : rows.slice(first, rows.findLastIndex(hasContent) + 1);
}

// Excel's plain "CSV" is often Windows-1252 rather than UTF-8, which would break ñ.
export function decodeText(bytes: ArrayBuffer | Uint8Array) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const header = source.split(/\r?\n/, 1)[0] ?? "";
  const separator = [",", ";", "\t"].reduce((best, next) => (header.split(next).length > header.split(best).length ? next : best));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length) rows.push([...row, cell]);
  return trimBlankRows(rows);
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (value: string) =>
  value.replace(/&(#x?[0-9a-fA-F]+|\w+);/g, (whole, name: string) => {
    if (name[0] !== "#") return ENTITIES[name] ?? whole;
    const code = name[1] === "x" ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

// Every <t> inside a cell or shared string, joined. Excel splits formatted text into several.
const textOf = (xml: string) => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((match) => decode(match[1])).join("");
const attribute = (tag: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag)?.[1] ?? "";
const elements = (xml: string, name: string) => [...xml.matchAll(new RegExp(`<(?:\\w+:)?${name}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${name}>)`, "g"))].map((match) => ({ tag: match[1] ?? "", body: match[2] ?? "" }));

const columnIndex = (reference: string) => [...reference.replace(/\d/g, "")].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;

// Which cell styles show a number as a date. Excel stores a date as a day count.
function dateStyles(styles: string) {
  const custom = new Map(elements(styles, "numFmt").map((item) => [attribute(item.tag, "numFmtId"), decode(attribute(item.tag, "formatCode"))]));
  const isDate = (id: string) => {
    const number = Number(id);
    if ((number >= 14 && number <= 17) || number === 22) return true;
    return /[dy]/i.test((custom.get(id) ?? "").replace(/"[^"]*"|\[[^\]]*\]|\\./g, ""));
  };
  return elements(elements(styles, "cellXfs")[0]?.body ?? "", "xf").map((item) => isDate(attribute(item.tag, "numFmtId")));
}

const MAX_SHEET_ROW = 10_000;

// The first sheet of the workbook.
export async function parseXlsx(data: ArrayBuffer | Uint8Array): Promise<string[][]> {
  const zip = await JSZip.loadAsync(data);
  const read = async (path: string) => (await zip.file(path)?.async("string")) ?? "";
  const first = elements(await read("xl/workbook.xml"), "sheet")[0];
  const relation = first ? attribute(first.tag, "r:id") : "";
  const target = elements(await read("xl/_rels/workbook.xml.rels"), "Relationship").find((item) => attribute(item.tag, "Id") === relation);
  const path = target ? attribute(target.tag, "Target") : "worksheets/sheet1.xml";
  const sheet = await read(path.startsWith("/") ? path.slice(1) : `xl/${path}`);
  if (!sheet) throw new Error("No sheet found.");
  const shared = elements(await read("xl/sharedStrings.xml"), "si").map((item) => textOf(item.body));
  const dated = dateStyles(await read("xl/styles.xml"));
  // Some Mac files count days from 1904 instead of 1899.
  const epoch = /date1904="(1|true)"/.test(await read("xl/workbook.xml")) ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);

  const rows: string[][] = [];
  for (const row of elements(sheet, "row")) {
    const cells: string[] = [];
    for (const cell of elements(row.body, "c")) {
      const type = attribute(cell.tag, "t");
      const raw = decode(elements(cell.body, "v")[0]?.body ?? "");
      const isDay = (type === "" || type === "n") && dated[Number(attribute(cell.tag, "s") || "0")] && /^\d+(\.\d+)?$/.test(raw) && +raw >= 1 && +raw < 80_000;
      const value = isDay ? new Date(epoch + Math.floor(+raw) * 86_400_000).toISOString().slice(0, 10) : type === "s" ? (shared[Number(raw)] ?? "") : type === "inlineStr" ? textOf(cell.body) : type === "b" ? (raw === "1" ? "yes" : "no") : /^\d+(\.\d+)?E\+?\d+$/i.test(raw) ? String(Number(raw)) : raw;
      const at = columnIndex(attribute(cell.tag, "r"));
      // Excel leaves empty cells out, so place each one by its address.
      cells[at >= 0 && at < 200 ? at : cells.length] = value;
    }
    const filled = Array.from(cells, (value) => value ?? "");
    // Excel may leave blank rows out, so place each row by its number.
    const number = Number(attribute(row.tag, "r"));
    if (hasContent(filled) && number > rows.length && number <= MAX_SHEET_ROW) {
      while (rows.length < number - 1) rows.push([]);
      rows.push(filled);
    } else if (hasContent(filled)) rows.push(filled);
  }
  return trimBlankRows(rows);
}
