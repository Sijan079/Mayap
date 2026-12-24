import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsePersonInput } from "./person-input.ts";

function source(...segments: string[]) {
  return readFileSync(join(process.cwd(), ...segments), "utf8");
}

const TEAM = "6f1d6d7e-3b1c-4a8e-9a43-2b8f4c1d9e10";

export function runPersonInputTests() {
  const create = (body: unknown) => parsePersonInput(body, "create");
  const update = (body: unknown) => parsePersonInput(body, "update");

  const ok = create({ firstName: "  Ana ", lastName: "Reyes" });
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.data.firstName, "Ana");
    assert.equal(ok.data.status, "REGULAR");
    assert.equal(ok.data.baptismStatus, "UNKNOWN");
    assert.deepEqual(ok.data.ministryIds, []);
    assert.equal(ok.data.phone, null);
    assert.equal(ok.data.email, null);
  }

  // Names are required.
  assert.equal(create({ firstName: "", lastName: "Reyes" }).ok, false);
  assert.equal(create({ firstName: "Ana" }).ok, false);
  assert.equal(create({ firstName: "x".repeat(81), lastName: "Reyes" }).ok, false);
  assert.equal(create("not an object").ok, false);
  assert.equal(create(null).ok, false);

  // The caller can never choose the workspace, the audit fields or an archived status.
  const sneaky = create({ firstName: "Ana", lastName: "Reyes", workspaceId: "other", createdByUserId: "x" });
  assert.ok(sneaky.ok);
  if (sneaky.ok) assert.deepEqual(Object.keys(sneaky.data).sort(), ["baptismDate", "baptismStatus", "birthdate", "custom", "email", "firstName", "gender", "lastName", "ministryIds", "notes", "phone", "status"]);
  assert.equal(create({ firstName: "Ana", lastName: "Reyes", status: "ARCHIVED" }).ok, false);
  assert.equal(update({ status: "ARCHIVED" }).ok, false);
  assert.equal(update({ status: "MEMBER" }).ok, true);

  // Phone and email are trimmed and checked; an empty one means none.
  const contact = create({ firstName: "Ana", lastName: "Reyes", phone: " +63 912-345-6789 ", email: "  Ana@Example.COM " });
  assert.ok(contact.ok);
  if (contact.ok) {
    assert.equal(contact.data.phone, "+63 912-345-6789");
    assert.equal(contact.data.email, "ana@example.com");
  }
  const blank = create({ firstName: "Ana", lastName: "Reyes", phone: "  ", email: "" });
  assert.ok(blank.ok);
  if (blank.ok) assert.deepEqual([blank.data.phone, blank.data.email], [null, null]);
  for (const phone of ["abc", "12", "<script>", "0912 345 6789 ext. 5", "1".repeat(40)]) assert.equal(create({ firstName: "A", lastName: "B", phone }).ok, false, phone);
  for (const email of ["nope", "a@b", "a b@c.com", `${"a".repeat(250)}@x.com`]) assert.equal(create({ firstName: "A", lastName: "B", email }).ok, false, email);

  // Notes: free text, line breaks kept, blank means none.
  const noted = create({ firstName: "A", lastName: "B", notes: "  Allergic to peanuts\nSits with Ana  " });
  assert.ok(noted.ok);
  if (noted.ok) assert.equal(noted.data.notes, "Allergic to peanuts\nSits with Ana");
  const unnoted = create({ firstName: "A", lastName: "B", notes: "   " });
  assert.ok(unnoted.ok);
  if (unnoted.ok) assert.equal(unnoted.data.notes, null);
  assert.equal(create({ firstName: "A", lastName: "B", notes: "x".repeat(2001) }).ok, false);
  // The form sends its own id, so sending it twice adds one person. Editing never takes one.
  const own = "3f0c1a52-7d1e-4b7a-9c55-0d8f6f0f2a11";
  const repeated = create({ id: own, firstName: "A", lastName: "B" });
  assert.equal(repeated.ok && repeated.data.id, own);
  assert.equal(create({ id: "1", firstName: "A", lastName: "B" }).ok, false);
  const edited = update({ id: own, firstName: "A" });
  assert.ok(edited.ok);
  if (edited.ok) assert.deepEqual(Object.keys(edited.data), ["firstName"]);
  // The id is only ever used to create. A repeat counts as saved only for the same workspace and the same member.
  const adding = readFileSync("src/features/mayap/people/people-queries.ts", "utf8");
  assert.match(adding, /isTaken\(error\) && \(await prisma\.person\.count\(\{ where: \{ id: data\.id, workspaceId: context\.workspaceId, createdByUserId: context\.userId \} \}\)\)/);

  // The row menu is a browser popover, shown over the page: inside the table's scroll box it was cut off on lower rows.
  const screen = readFileSync(join(process.cwd(), "src", "features", "mayap", "app", "people-screen.tsx"), "utf8");
  assert.match(screen, /<RowMenu /);
  assert.match(readFileSync(join(process.cwd(), "src", "features", "mayap", "ui", "parts.tsx"), "utf8"), /popover="auto"/);

  // Page titles keep their buttons on the same row; the buttons shrink to icons instead of wrapping.
  assert.doesNotMatch(screen, /flex-wrap items-center (justify-(between|end) )?gap-[234]/);

  // Dates: real, not in the future. A baptism date needs Baptized.
  assert.equal(create({ firstName: "A", lastName: "B", birthdate: "1990-02-30" }).ok, false);
  assert.equal(create({ firstName: "A", lastName: "B", birthdate: "2999-01-01" }).ok, false);
  assert.equal(create({ firstName: "A", lastName: "B", birthdate: "1990-05-17" }).ok, true);
  assert.equal(create({ firstName: "A", lastName: "B", baptismStatus: "UNKNOWN", baptismDate: "2010-01-01" }).ok, false);
  assert.equal(create({ firstName: "A", lastName: "B", baptismStatus: "BAPTIZED", baptismDate: "2010-01-01" }).ok, true);

  // Teams: real ids, no repeats, a sane maximum.
  const teams = create({ firstName: "A", lastName: "B", ministryIds: [TEAM, TEAM] });
  assert.ok(teams.ok);
  if (teams.ok) assert.deepEqual(teams.data.ministryIds, [TEAM]);
  assert.equal(create({ firstName: "A", lastName: "B", ministryIds: ["nope"] }).ok, false);

  // An edit changes only what is sent, and must change something.
  assert.equal(update({}).ok, false);
  const patch = update({ phone: "" });
  assert.ok(patch.ok);
  if (patch.ok) assert.deepEqual(Object.keys(patch.data), ["phone"]);

  // The archived list is for people who can restore, checked on the server and not only by hiding the tab.
  assert.match(source("src", "app", "api", "mayap", "people", "route.ts"), /params\.archived && !permissions\.canEdit/);

  // The schema has the two new columns, and the list never selects them.
  const schema = source("prisma", "schema.prisma");
  const person = schema.slice(schema.indexOf("model Person {"), schema.indexOf("model Ministry {"));
  assert.match(person, /phone\s+String\?/);
  assert.match(person, /email\s+String\?/);
  assert.match(person, /notes\s+String\?/);
  const queries = source("src", "features", "mayap", "people", "people-queries.ts");
  const listSelect = queries.slice(queries.indexOf("const PERSON_SELECT"), queries.indexOf("type PersonRow"));
  assert.doesNotMatch(listSelect, /phone|email|notes/);

  // Every write stays inside the caller's workspace and records who did it.
  assert.match(queries, /updateMany\(\{\s*where: \{ id, workspaceId: context\.workspaceId \}/);
  assert.doesNotMatch(queries, /person\.update\(/);
  assert.match(queries, /workspaceId: context\.workspaceId, active: true, serviceOnly: false/);
  assert.match(queries, /createdByUserId: context\.userId/);
  assert.match(queries, /updatedByUserId: context\.userId/);
  assert.doesNotMatch(queries, /person\.delete/);

  // Archive and restore need the Edit grant; create needs Create. Same-origin is checked first, on every writing route.
  const routes: [string[], RegExp, string][] = [
    [["people", "route.ts"], /export async function POST/, "CREATE"],
    [["people", "[id]", "route.ts"], /export async function PATCH/, "EDIT"],
    [["people", "[id]", "archive", "route.ts"], /export async function POST/, "EDIT"],
    [["people", "[id]", "restore", "route.ts"], /export async function POST/, "EDIT"],
  ];
  for (const [parts, method, action] of routes) {
    const route = source("src", "app", "api", "mayap", ...parts);
    assert.match(route, method, parts.join("/"));
    const origin = route.indexOf("requireSameOrigin(request)");
    const guard = route.indexOf(`requireMayapPeopleAction(`);
    assert.ok(origin !== -1 && guard !== -1 && origin < guard, `${parts.join("/")}: same-origin first`);
    assert.match(route, new RegExp(`requireMayapPeopleAction\\(.*"${action}"\\)`), `${parts.join("/")}: ${action}`);
    assert.doesNotMatch(route, /export async function DELETE/);
  }
}
