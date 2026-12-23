import assert from "node:assert/strict";
import JSZip from "jszip";
import { exportColumns, parseExportRequest, toCsv, toXlsx } from "./person-export.ts";

export async function runPersonExportTests() {
  const fieldId = "3f2b8c1e-1111-4222-8333-944455556666";
  const columns = exportColumns([{ id: fieldId, name: "Group", type: "TEXT", adminOnly: false }]);
  // Only name, team and status start ticked. Contact, birthday, baptism, notes and custom fields do not.
  assert.deepEqual(columns.filter((column) => column.ticked).map((column) => column.key), ["firstName", "lastName", "status", "teams"]);

  const good = parseExportRequest({ columns: ["phone", "firstName", fieldId], format: "csv" }, columns);
  assert.ok(good.ok);
  // The file keeps the screen's column order, not the order sent.
  assert.deepEqual(good.data.columns.map((column) => column.key), ["firstName", "phone", fieldId]);
  assert.ok(!parseExportRequest({ columns: [], format: "csv" }, columns).ok);
  assert.ok(!parseExportRequest({ columns: ["passwordHash"], format: "csv" }, columns).ok);
  assert.ok(!parseExportRequest({ columns: ["firstName"], format: "pdf" }, columns).ok);
  assert.ok(!parseExportRequest(null, columns).ok);

  // A cell can never start a spreadsheet formula. Phone numbers stay as typed.
  const csv = toCsv([["Name", "Phone"], ['=HYPERLINK("x")', "+63 900 111"], ["a,b\nc", "@cmd"], ["+A1", "-2"]]);
  assert.equal(csv, '\uFEFFName,Phone\r\n"\'=HYPERLINK(""x"")",+63 900 111\r\n"a,b\nc",\'@cmd\r\n\'+A1,-2\r\n');

  const zip = await JSZip.loadAsync(await toXlsx([["Name"], ["<Ann & Bo>\u0001"], ["=1+1"]]));
  const sheet = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
  assert.match(sheet, /&lt;Ann &amp; Bo&gt;<\/t>/);
  // Every cell is inline text, so Excel never evaluates it.
  assert.doesNotMatch(sheet, /<f>/);
  assert.match(sheet, /<c r="A3" t="inlineStr"><is><t xml:space="preserve">=1\+1<\/t>/);
  assert.ok(zip.file("xl/workbook.xml") && zip.file("[Content_Types].xml") && zip.file("_rels/.rels"));
}
