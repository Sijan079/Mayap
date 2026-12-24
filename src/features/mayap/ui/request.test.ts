import assert from "node:assert/strict";
import { request } from "./request.ts";
import { savedMessage, showSaved } from "./saved-store.ts";

// Every failure says what went wrong and what to do next.
export async function runMayapRequestTests() {
  const real = globalThis.fetch;
  const answer = (status: number, body: unknown) => { globalThis.fetch = async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status }); };
  const said = (what: string) => request(what, "/x").then(() => "", (error: Error) => error.message);
  try {
    answer(200, { ok: true });
    assert.equal((await request("save the team", "/x")).status, 200);
    // The server knows the reason, so its own words are used.
    answer(409, { error: "A team with that name already exists." });
    assert.equal(await said("save the team"), "A team with that name already exists.");
    // A server fault has no reason a person can act on.
    answer(500, { error: "Something went wrong." });
    assert.equal(await said("save the team"), "Could not save the team. The server had a problem. Try again in a minute.");
    answer(400, "<html>");
    assert.equal(await said("save the team"), "Could not save the team. Try again.");
    answer(401, { error: "Authentication required." });
    assert.equal(await said("save the team"), "Could not save the team. You are signed out. Sign in from another tab, then try again.");
    // Someone else removed it while this page was open.
    answer(404, { error: "Team not found." });
    assert.equal(await said("save the team"), "Team not found. Reload the page.");
    globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
    assert.equal(await said("save the team"), "Could not save the team. Check your connection, then try again.");
    // "Saved" from the last save never sits beside an error; loading a list leaves it up.
    showSaved();
    await said("load people");
    assert.equal(savedMessage(), "Saved");
    await request("save the team", "/x", { method: "POST" }).catch(() => {});
    assert.equal(savedMessage(), "");
    // A cancelled load is not a failure to show.
    globalThis.fetch = async () => { throw new DOMException("stop", "AbortError"); };
    await assert.rejects(request("load people", "/x"), { name: "AbortError" });
  } finally {
    globalThis.fetch = real;
  }
}
