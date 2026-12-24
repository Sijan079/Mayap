import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { addedLabel, birthdayLabel, fullName, pageWindow, parseListParams, peopleFilter, statusLabel, teamsLabel } from "./people-view.ts";

function source(...segments: string[]) {
  return readFileSync(join(process.cwd(), "src", ...segments), "utf8");
}

export function runMayapPeopleTests() {
  assert.equal(fullName("Maria", "Santos"), "Maria Santos");
  assert.equal(fullName("Maria", ""), "Maria");

  assert.equal(addedLabel(new Date("2026-12-12T08:00:00.000Z")), "Dec 12");
  assert.equal(addedLabel(new Date("2026-01-03T23:30:00.000Z")), "Jan 3");

  assert.equal(birthdayLabel(new Date("1990-01-21T00:00:00.000Z")), "January 21");
  assert.equal(birthdayLabel(null), "");

  assert.equal(teamsLabel([]), "No team");
  assert.equal(teamsLabel(["Worship"]), "Worship");
  assert.equal(teamsLabel(["Worship", "Ushers"]), "Ushers, Worship");

  assert.equal(statusLabel("VISITOR"), "Visitor");
  assert.equal(statusLabel("REGULAR"), "Regular");
  assert.equal(statusLabel("MEMBER"), "Member");
  assert.equal(statusLabel("INACTIVE"), "Inactive");
  assert.equal(statusLabel("ARCHIVED"), "Archived");

  // List parameters are clamped, never trusted.
  assert.deepEqual(parseListParams(new URLSearchParams("")), { search: "", teamId: "", archived: false, page: 1, pageSize: 25 });
  assert.deepEqual(parseListParams(new URLSearchParams("search=%20Ana%20&teamId=t1&page=3&pageSize=10")), { search: "Ana", teamId: "t1", archived: false, page: 3, pageSize: 10 });
  assert.equal(parseListParams(new URLSearchParams("archived=1")).archived, true);
  assert.equal(parseListParams(new URLSearchParams("archived=yes")).archived, false);
  assert.equal(parseListParams(new URLSearchParams("page=-4")).page, 1);
  assert.equal(parseListParams(new URLSearchParams("page=abc")).page, 1);
  assert.equal(parseListParams(new URLSearchParams("pageSize=5000")).pageSize, 100);
  assert.equal(parseListParams(new URLSearchParams("pageSize=0")).pageSize, 25);
  assert.equal(parseListParams(new URLSearchParams(`search=${"x".repeat(300)}`)).search.length, 80);

  // The team tab lives in the address. A team that is gone, or a tab this person may not open, falls back to All.
  const teams = [{ id: "t1" }];
  assert.equal(peopleFilter("t1", teams, false), "t1");
  assert.equal(peopleFilter("none", teams, false), "none");
  assert.equal(peopleFilter("archived", teams, true), "archived");
  assert.equal(peopleFilter("archived", teams, false), "");
  assert.equal(peopleFilter("gone", teams, true), "");
  assert.equal(peopleFilter(null, teams, true), "");
  assert.equal(peopleFilter(["t1", "none"], teams, true), "");

  assert.deepEqual(pageWindow(1, 25, 48), { from: 1, to: 25 });
  assert.deepEqual(pageWindow(2, 25, 48), { from: 26, to: 48 });
  assert.deepEqual(pageWindow(1, 25, 0), { from: 0, to: 0 });

  // Every read route checks membership and the People view grant itself, and stays inside its workspace.
  const routes = [
    ["app", "api", "mayap", "people", "route.ts"],
    ["app", "api", "mayap", "people", "[id]", "route.ts"],
    ["app", "api", "mayap", "teams", "route.ts"],
  ];
  for (const segments of routes) {
    const text = source(...segments);
    assert.match(text, /requireMayapPeopleView\(workspaceSlugFromRequest\(request\)\)/, segments.join("/"));
    assert.doesNotMatch(text, /getActiveWorkspaceId/, segments.join("/"));
    // People and Teams both write; person-input.test.ts and team-input.test.ts cover those.
    assert.doesNotMatch(text, /export async function (PUT|DELETE)/, segments.join("/"));
  }
  const queries = source("features", "mayap", "people", "people-queries.ts");
  assert.match(queries, /workspaceId: context\.workspaceId/);
  assert.doesNotMatch(queries, /findUnique\(\{ where: \{ id/);
  const access = source("features", "mayap", "people", "people-access.ts");
  assert.match(access, /requireWorkspaceContext\(workspaceSlug\)/);
  assert.match(access, /canPerformPeopleAction\(context\.role, "VIEW"/);
  assert.match(access, /hasModuleAction\(context, "PEOPLE", "VIEW"\)/);
  // The slug comes from the header the proxy sets, never from the request body or query.
  assert.match(access, /x-worship-workspace-slug/);
  // The page loads data only after the same check.
  assert.match(source("app", "w", "[workspaceSlug]", "[[...path]]", "page.tsx"), /requireMayapPeopleView\(workspaceSlug\)/);
}
