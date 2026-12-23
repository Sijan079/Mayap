import assert from "node:assert/strict";
import { decodeText, parseCsv, parseXlsx } from "./person-import-file.ts";
import JSZip from "jszip";
import { toCsv, toXlsx } from "./person-export.ts";
import { guessColumns, parseDate, planImport, splitName, type ImportRequest } from "./person-import.ts";

export async function runPersonImportTests() {
  // Files: what we export reads back, plus quotes, line breaks and a semicolon file.
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, y","say ""hi""\nbye"\r\n\r\n'), [["a", "b"], ["x, y", 'say "hi"\nbye']]);
  assert.deepEqual(parseCsv("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(parseCsv(toCsv([["Phone"], ["=x"]])), [["Phone"], ["'=x"]]);
  assert.deepEqual(await parseXlsx(await toXlsx([["Name", "", "Note"], ["Ann & <Bo>", "", "l1\nl2"]])), [["Name", "", "Note"], ["Ann & <Bo>", "", "l1\nl2"]]);

  // Blank rows keep their place, and an Excel "CSV" in Windows-1252 keeps its ñ.
  assert.deepEqual(parseCsv("a\n1\n\n2\n\n"), [["a"], ["1"], [""], ["2"]]);
  assert.equal(decodeText(new Uint8Array([0x50, 0x65, 0xf1, 0x61])), "Peña");

  // A file as Excel writes it: shared strings, a styled date, a numeric phone, a gap and a skipped row.
  const real = new JSZip();
  real.file("xl/workbook.xml", '<workbook><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>');
  real.file("xl/_rels/workbook.xml.rels", '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>');
  real.file("xl/sharedStrings.xml", "<sst><si><t>Name</t></si><si><r><t>Peñ</t></r><r><t>a</t></r></si></sst>");
  real.file("xl/styles.xml", '<styleSheet><numFmts><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/></cellXfs></styleSheet>');
  real.file("xl/worksheets/sheet1.xml", '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3" s="1"><v>32941</v></c><c r="D3" s="2"><v>32941</v></c><c r="E3"><v>9272222222</v></c></row></sheetData></worksheet>');
  assert.deepEqual(await parseXlsx(await real.generateAsync({ type: "uint8array" })), [["Name"], [], ["Peña", "", "1990-03-09", "1990-03-09", "9272222222"]]);

  assert.deepEqual(splitName("Juan Dela Cruz"), ["Juan", "Dela Cruz"]);
  assert.deepEqual(splitName("Ana Marie Santos"), ["Ana Marie", "Santos"]);
  assert.deepEqual(splitName("Santos, Maria"), ["Maria", "Santos"]);
  assert.deepEqual(splitName("Cher"), ["Cher", ""]);

  assert.equal(parseDate("1990-03-09", false), "1990-03-09");
  assert.equal(parseDate("3/9/1990", false), "1990-03-09");
  assert.equal(parseDate("3/9/1990", true), "1990-09-03");
  assert.equal(parseDate("March 9, 1990", false), "1990-03-09");
  assert.equal(parseDate("9 Mar 1990", false), "1990-03-09");
  assert.equal(parseDate("32941", false), "1990-03-09"); // an Excel date cell
  assert.equal(parseDate("3/9/90", false), null);
  assert.equal(parseDate("31/02/1990", true), null);

  const groupId = "3f2b8c1e-1111-4222-8333-944455556666";
  const teamId = "3f2b8c1e-1111-4222-8333-944455557777";
  const fields = [{ id: groupId, name: "Group", type: "YES_NO" as const, adminOnly: false }];
  assert.deepEqual(guessColumns(["Full name", "Mobile", "Email address", "Ministry", "group", "Shoe size"], fields), ["name", "phone", "email", "teams", groupId, ""]);

  const request: ImportRequest = {
    headers: ["Name", "Phone", "Team", "Status", "Group", "Shoe"],
    columns: [{ to: "name" }, { to: "phone" }, { to: "teams" }, { to: "status" }, { to: groupId }, { to: "new", name: "Shoe size", type: "NUMBER" }],
    dayFirst: false,
    addAnyway: [],
    rows: [
      ["Grace Villanueva", "'+63 927 555 0103", "youth", "member", "Y", "1,000"], // row 2: good
      ["Ben Garcia", "0927", "", "", "", ""], // row 3: short phone
      ["", "", "", "", "", ""], // row 4: empty, ignored
      ["maria santos", "", "Choir", "", "", ""], // row 5: unknown team
      ["Maria Santos", "", "", "", "", ""], // row 6: already in the workspace
      ["Grace Villanueva", "", "", "", "", ""], // row 7: twice in the file
    ],
  };
  const workspace = { fields, teams: [{ id: teamId, name: "Youth" }], existing: [{ firstName: "Maria", lastName: "Santos", email: null }] };
  const plan = planImport(request, workspace);
  assert.ok(plan.ok);
  assert.deepEqual(plan.problems.map((p) => [p.row, p.column]), [[3, 1], [5, 2]]);
  assert.deepEqual(plan.duplicates.map((d) => d.row), [6, 7]);
  assert.equal(plan.ready.length, 1);
  const [grace] = plan.ready;
  assert.equal(grace.person.phone, "+63 927 555 0103");
  assert.equal(grace.person.status, "MEMBER");
  assert.deepEqual(grace.person.ministryIds, [teamId]);
  assert.deepEqual(grace.values, [{ column: 4, value: "yes" }, { column: 5, value: "1000" }]);
  assert.equal(plan.newFields.length, 1);
  const again = planImport({ ...request, addAnyway: [6] }, workspace);
  assert.ok(again.ok && again.ready.length === 2);

  // Refused as a whole: no name, two columns into one place, a taken or built-in new field name, too many rows.
  for (const bad of [
    { ...request, columns: request.columns.map((c, i) => (i === 0 ? { to: "" } : c)) },
    { ...request, columns: request.columns.map((c, i) => (i === 3 ? { to: "phone" } : c)) },
    { ...request, columns: request.columns.map((c, i) => (i === 5 ? { to: "new", name: "Phone", type: "TEXT" as const } : c)) },
    { ...request, columns: request.columns.map((c, i) => (i === 5 ? { to: "new", name: "group", type: "TEXT" as const } : c)) },
    { ...request, rows: Array.from({ length: 2001 }, () => request.rows[0]) },
  ]) {
    assert.ok(!planImport(bad, workspace).ok);
  }
}
