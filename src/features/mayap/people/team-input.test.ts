import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseNewTeam, parseTeamChange, parseTeamPeople } from "./team-input.ts";

export function runTeamInputTests() {
  const id = "3f2b8c1e-1111-4222-8333-944455556666";
  const made = parseNewTeam({ name: "  Youth   Band ", leaderId: null, workspaceId: "other" });
  assert.deepEqual(made, { ok: true, data: { name: "Youth Band", leaderId: null } });
  assert.ok(!parseNewTeam({ name: " " }).ok);
  // Import splits a Teams cell on , and ; so a name cannot hold them.
  assert.ok(!parseNewTeam({ name: "Music, Tech" }).ok);
  assert.ok(!parseNewTeam({ name: "A;B" }).ok);
  assert.ok(!parseNewTeam({ name: "No team" }).ok);
  // A rename alone leaves the leader untouched, so an archived leader keeps the link.
  assert.deepEqual(parseTeamChange({ name: "Ushers" }), { ok: true, data: { name: "Ushers" } });
  assert.ok(!parseTeamChange({}).ok);
  assert.deepEqual(parseTeamPeople({ personIds: [id, id] }), { ok: true, data: [id] });
  assert.ok(!parseTeamPeople({ personIds: [] }).ok);
  assert.ok(!parseTeamPeople({ personIds: ["nope"] }).ok);

  // Every write is same-origin, needs People edit, and an archived team never drops its members.
  for (const path of ["route.ts", "[id]/route.ts", "[id]/archive/route.ts", "[id]/restore/route.ts", "[id]/people/route.ts"]) {
    const route = readFileSync(new URL(`../../../app/api/mayap/teams/${path}`, import.meta.url), "utf8");
    assert.match(route, /requireSameOrigin\(request\)/);
    assert.match(route, /requireMayapPeopleAction\(workspaceSlugFromRequest\(request\), "EDIT"\)/);
  }
  const queries = readFileSync(new URL("./people-queries.ts", import.meta.url), "utf8");
  assert.match(queries, /personMinistry\.deleteMany\(\{ where: \{ personId: id, ministry: LIVE_TEAM \} \}\)/);
}
