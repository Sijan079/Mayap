import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseFieldChange, parseNewField, planFieldValues, type FieldDefinition } from "./person-fields.ts";

const school: FieldDefinition = { id: "11111111-1111-4111-8111-111111111111", type: "TEXT", adminOnly: false };
const joined: FieldDefinition = { id: "22222222-2222-4222-8222-222222222222", type: "DATE", adminOnly: false };
const count: FieldDefinition = { id: "33333333-3333-4333-8333-333333333333", type: "NUMBER", adminOnly: false };
const secret: FieldDefinition = { id: "44444444-4444-4444-8444-444444444444", type: "YES_NO", adminOnly: true };
const all = [school, joined, count, secret];

export function runPersonFieldTests() {
  const made = parseNewField({ name: "  Guardian   phone ", type: "TEXT", adminOnly: true, workspaceId: "other" });
  assert.ok(made.ok);
  if (made.ok) assert.deepEqual(made.data, { name: "Guardian phone", nameKey: "guardian phone", type: "TEXT", adminOnly: true });
  for (const name of ["", "Phone", "first NAME", "Notes", "x".repeat(41)]) assert.equal(parseNewField({ name, type: "TEXT" }).ok, false, name);
  assert.equal(parseNewField({ name: "School", type: "CHOICE" }).ok, false);

  // The type is fixed once made.
  const change = parseFieldChange({ name: "School name", type: "NUMBER" });
  assert.ok(change.ok);
  if (change.ok) assert.deepEqual(change.data, { name: "School name", nameKey: "school name" });
  assert.equal(parseFieldChange({}).ok, false);

  // Only what was sent changes: blank clears, anything left out stays as it is.
  const plan = planFieldValues(all, { [school.id]: " Holy Angel ", [joined.id]: "" }, false);
  assert.ok(plan.ok);
  if (plan.ok) assert.deepEqual([plan.set, plan.clear], [[{ fieldId: school.id, value: "Holy Angel" }], [joined.id]]);
  // Dates may be in the future; they still have to be real.
  assert.ok(planFieldValues(all, { [joined.id]: "2030-01-31" }, false).ok);
  assert.equal(planFieldValues(all, { [joined.id]: "2030-02-31" }, false).ok, false);
  assert.equal(planFieldValues(all, { [count.id]: "twelve" }, false).ok, false);
  assert.ok(planFieldValues(all, { [count.id]: "12.5" }, false).ok);
  assert.equal(planFieldValues(all, { [secret.id]: "maybe" }, true).ok, false);
  // A field from elsewhere, or one this person may not see, is refused.
  assert.equal(planFieldValues(all, { "55555555-5555-4555-8555-555555555555": "x" }, true).ok, false);
  assert.equal(planFieldValues(all, { [secret.id]: "yes" }, false).ok, false);
  assert.ok(planFieldValues(all, { [secret.id]: "yes" }, true).ok);

  const read = (...parts: string[]) => readFileSync(join(process.cwd(), ...parts), "utf8");
  const sql = read("prisma", "migrations-current", "20261223170000_person_fields", "migration.sql");
  for (const table of ["PersonField", "PersonFieldValue"]) {
    assert.ok(sql.includes(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`), table);
    assert.ok(sql.includes(`REVOKE ALL ON TABLE "${table}" FROM anon, authenticated`), table);
  }
  // Every write checks the site it came from and the caller's role.
  for (const path of [["route.ts"], ["[id]", "route.ts"], ["[id]", "archive", "route.ts"], ["[id]", "restore", "route.ts"]]) {
    const full = join(process.cwd(), "src", "app", "api", "mayap", "fields", ...path);
    assert.ok(existsSync(full), path.join("/"));
    const source = readFileSync(full, "utf8");
    assert.match(source, /requireSameOrigin\(request\)/, path.join("/"));
    assert.match(source, /requireFieldManager\(/, path.join("/"));
  }
}
